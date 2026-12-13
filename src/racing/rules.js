// Plaid Racing: game state and rules. Pure logic, no DOM, no timers.
//
// Each turn a car picks a heading (same, or 45 degrees left/right) and a speed (-1/0/+1, at
// least 1), then moves `speed` cells in a straight line. Leaving the track is a crash.
import { randomRng } from '../rng.js';
import { DIRS, Track } from './track.js';

export { DIRS };
export const MAXV = 10; // top speed
export const MINW = 30, MINH = 24; // smallest sheet, in cells

export const nodeKey = (n) => `${n[0]},${n[1]}`;
const sameNode = (a, b) => a[0] === b[0] && a[1] === b[1];

/** Python-style round(): halves go to the even neighbour (it decides where the cars start). */
export function roundHalfEven(x) {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

export class Player {
  constructor(idx, pos) {
    this.idx = idx;
    this.pos = pos;
    this.dir = 0;
    this.speed = 1;
    this.trail = [[pos]]; // one polyline per stretch between crashes
    this.crashes = 0;
    this.turns = 0;
    this.hits = []; // wall-hit points
    this.stops = new Set([nodeKey(pos)]); // cells where a move ended
    this.restart = true; // at the start or after a crash the next move must be speed 1
  }
}

/**
 * Move `v` cells from `pos` along heading `d`. `others` are the positions of the other cars.
 * status: "crash" (left the track), "blocked" (touched another car), "finish" (reached the
 * finish line, `last` is where) or "ok". `path` lists the cells visited, `pos` first.
 */
export function simMove(track, pos, d, v, others = []) {
  const [dx, dy] = DIRS[d];
  const path = [pos];
  for (let i = 1; i <= v; i++) {
    const n = [pos[0] + dx * i, pos[1] + dy * i];
    if (!track.isInside(n[0], n[1])) return { status: 'crash', path, last: n };
    if (others.some((o) => sameNode(o, n))) return { status: 'blocked', path, last: n };
    path.push(n);
    if (n[0] >= track.fin && Math.abs(n[1] - track.finY) < 8) return { status: 'finish', path, last: n };
  }
  return { status: 'ok', path, last: path[path.length - 1] };
}

export class Game {
  constructor(rng = randomRng) {
    this.rng = rng;
    this.nplayers = 1;
    this.computers = false; // true: every player except the first (Red) is the computer
    this.level = 'Medium';
    this.fresh = true; // no move has been played yet, so the track may still be regenerated
    this.track = null;
    this.players = [];
    this.cands = [];
    this.over = false;
    this.turn = 0;
    // The last thing worth telling the player: {type: 'crash'|'blocked', player}. It stays until a
    // normal move is made.
    this.event = null;
  }

  /**
   * Start a race for n players on a new track.
   * opts: W, H (sheet size in cells), computers, level; `track` supplies a ready track
   * instead (tests).
   */
  start(n, opts = {}) {
    if (opts.computers !== undefined) this.computers = opts.computers;
    if (opts.level !== undefined) this.level = opts.level;
    this.nplayers = n;
    this.fresh = true;
    this.track = opts.track || new Track(this.rng, opts.W ?? MINW, opts.H ?? MINH);
    const nodes = this.track.startNodes;
    const m = nodes.length;
    this.players = [];
    for (let k = 0; k < n; k++) {
      this.players.push(new Player(k, nodes[roundHalfEven(((k + 1) * (m - 1)) / (n + 1))]));
    }
    this.turn = 0;
    this.over = false;
    this.event = null;
    this.beginTurn();
  }

  isPc(idx = this.turn) {
    return this.computers && idx >= 1;
  }

  /** Simulate a move of the player on turn; `static` ignores the other cars. */
  sim(pos, d, v, isStatic = false) {
    const others = isStatic ? [] : this.players.filter((o) => o !== this.players[this.turn]).map((o) => o.pos);
    return simMove(this.track, pos, d, v, others);
  }

  /** Work out the legal moves of the player on turn; skip players who have none. */
  beginTurn() {
    let skips = 0;
    for (;;) {
      const pl = this.players[this.turn];
      this.cands = [];
      if (!this.over) {
        for (let dd = -1; dd <= 1; dd++) {
          for (let dv = -1; dv <= 1; dv++) {
            const d = (pl.dir + dd + 8) % 8, v = pl.speed + dv;
            if (v < 1 || v > MAXV || (pl.restart && v !== 1)) continue;
            const { status, path, last } = this.sim(pl.pos, d, v);
            if (status === 'blocked') continue;
            const dest = [pl.pos[0] + DIRS[d][0] * v, pl.pos[1] + DIRS[d][1] * v];
            // A finishing move stops at the line, so its dot must be shown there: `dest`
            // (v cells ahead) can lie beyond the sheet and would be invisible and unclickable.
            const show = status === 'finish' ? last : dest;
            this.cands.push({ d, v, status, path, last, dest, show });
          }
        }
      }
      if (this.over || this.cands.length) return;
      // every move is blocked by other cars: skip the turn
      pl.restart = true;
      this.event = { type: 'blocked', player: pl.idx };
      this.turn = (this.turn + 1) % this.nplayers;
      // (with at most 3 cars this cannot happen; the counter only guards against looping)
      if (this.nplayers === 1 || ++skips >= this.nplayers) return;
    }
  }

  /** Make move `c` (one of this.cands) for the player on turn. */
  play(c) {
    const pl = this.players[this.turn];
    this.fresh = false;
    pl.turns++;
    pl.restart = false;
    pl.trail[pl.trail.length - 1].push(...c.path.slice(1));
    if (c.status === 'ok') {
      pl.pos = c.dest;
      pl.dir = c.d;
      pl.speed = c.v;
      pl.stops.add(nodeKey(pl.pos));
      this.event = null;
    } else if (c.status === 'finish') {
      pl.pos = c.last;
      pl.stops.add(nodeKey(pl.pos));
      this.over = true;
    } else {
      // crash: back to the last good cell, one cell on along the track if it is free
      pl.crashes++;
      pl.hits.push(c.last);
      let back = c.path[c.path.length - 1];
      const d = this.track.headingAt(back);
      const nxt = [back[0] + DIRS[d][0], back[1] + DIRS[d][1]];
      if (this.track.isInside(nxt[0], nxt[1]) && this.players.every((o) => !sameNode(o.pos, nxt))) {
        back = nxt;
      }
      pl.pos = back;
      pl.dir = d;
      pl.speed = 1;
      pl.restart = true;
      pl.stops.add(nodeKey(back));
      pl.trail.push([back]);
      this.event = { type: 'crash', player: pl.idx };
    }
    if (!this.over) this.turn = (this.turn + 1) % this.nplayers;
    this.beginTurn();
  }

  /** The winner once the race is over. */
  get winner() {
    return this.over ? this.players[this.turn] : null;
  }
}
