// Area Duel rules: players claim rectangles of a named area on a plaid sheet, starting from their
// corner and growing their territory. Pure logic with no DOM access and no timers, so it can be
// tested in Node; the UI owns delays and animation.
import { randomRng, choice } from '../rng.js';
import { weightedChoice } from './stats.js';

export const CELL = 32; // preferred square size in pixels
export const PAD = 20; // margin around the field on a roomy board, in pixels
export const MIN_CELL = 10;
export const MIN_W = 12, MAX_W = 40; // field size in squares
export const MIN_H = 9, MAX_H = 30;

/** Seats per mode. Corners: Red top-left, Blue bottom-right, Green top-right. */
export const MODES = {
  hh: ['human', 'human'],
  hc: ['human', 'bot'],
  hhc: ['human', 'human', 'bot'],
  hcc: ['human', 'bot', 'bot'],
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Margin around the field: PAD, but smaller on small (phone) boards so they are not wasted on empty paper. */
export function boardPad(cw, ch) {
  return clamp(Math.round(Math.min(cw, ch) / 25), 10, PAD);
}

/**
 * Square size (px) and field size (squares) for a board of cw x ch pixels. Squares are CELL px;
 * once the field would pass MAX_W x MAX_H squares they grow instead, so the board fills the space.
 * The result always fits, and a hidden (zero-size) board gives the smallest field.
 */
export function fieldLayout(cw, ch) {
  const pad = boardPad(cw, ch);
  const iw = cw - 2 * pad;
  const ih = ch - 2 * pad;
  if (iw <= 0 || ih <= 0) return { cell: CELL, W: MIN_W, H: MIN_H };
  let cell = Math.max(CELL, iw / MAX_W, ih / MAX_H);
  let W = MIN_W;
  let H = MIN_H;
  // the minimum width or height can force smaller squares, which in turn leaves room for more rows
  // or columns, so settle the two (it converges in a pass or two)
  for (let i = 0; i < 3; i++) {
    H = clamp(Math.floor(ih / cell), MIN_H, MAX_H);
    cell = Math.min(cell, ih / H);
    W = clamp(Math.floor(iw / cell), MIN_W, MAX_W);
    cell = Math.min(cell, iw / W);
  }
  return { cell: Math.max(MIN_CELL, cell), W, H };
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class Game {
  /**
   * rng: random source. weight(a, b): how likely a human is to be asked a x b (see Stats).
   * onAnswer(pair, correct, seconds): seconds since the question was asked; called for every valid rectangle a human submits.
   */
  constructor({ rng = randomRng, weight = () => 1, onAnswer = null, now = () => Date.now() } = {}) {
    this.now = now;
    this.askedAt = 0;
    this.pausedAt = null;
    this.rng = rng;
    this.weight = weight;
    this.onAnswer = onAnswer;
    this.W = 16;
    this.H = 12;
    this.maxn = 10;
    this.mode = 'hh';
    this.level = 'medium';
    this.kinds = MODES.hh;
    this.n = 2;
    this.own = new Map(); // cell key -> owner
    this.rects = []; // claimed rectangles { x, y, w, h, owner }, kept to draw their borders
    this.corners = [];
    this.homeNodes = [];
    this.homeCells = [];
    this.turn = 0;
    this.over = true;
    this.anchor = null; // the walk: anchor node, then head node
    this.head = null;
    this.pair = null; // the question: the product asked, and its area
    this.target = 0;
  }

  /**
   * Start a game. Returns what happened while giving the first question ({ skipped, over }).
   * `W` x `H` is the field in squares; `maxn` is the multiplication table limit (a side is at most maxn).
   */
  newGame({ mode = 'hc', maxn = 10, level = 'medium', W = 16, H = 12 } = {}) {
    this.mode = mode;
    this.maxn = maxn;
    this.level = level;
    this.W = W;
    this.H = H;
    this.kinds = MODES[mode];
    this.n = this.kinds.length;
    this.own = new Map();
    this.rects = [];
    // a start "base" is two short lines (2 + 2) along the walls at the player's corner
    this.corners = [[0, 0, 1, 1], [W, H, -1, -1], [W, 0, -1, 1]].slice(0, this.n);
    this.homeNodes = [];
    this.homeCells = [];
    for (const [cx, cy, sx, sy] of this.corners) {
      this.homeNodes.push(new Set([[cx, cy], [cx + sx, cy], [cx + 2 * sx, cy], [cx, cy + sy], [cx, cy + 2 * sy]]
        .map(([x, y]) => this.nodeKey(x, y))));
      const kx = sx > 0 ? cx : cx - 1;
      const ky = sy > 0 ? cy : cy - 1;
      this.homeCells.push(new Set([[kx, ky], [kx + sx, ky], [kx, ky + sy]].map(([x, y]) => this.cellKey(x, y))));
    }
    this.turn = 0;
    this.over = false;
    this.anchor = this.head = null;
    return this.nextQuestion();
  }

  // ---------- small helpers ----------
  cellKey(x, y) { return y * this.W + x; }
  nodeKey(x, y) { return y * (this.W + 1) + x; }

  /** Who owns square (x, y), or undefined (also outside the field). */
  ownerAt(x, y) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return undefined;
    return this.own.get(this.cellKey(x, y));
  }

  count(p) {
    let n = 0;
    for (const v of this.own.values()) if (v === p) n++;
    return n;
  }

  counts() { return this.kinds.map((_, p) => this.count(p)); }

  /** Players with the most squares (several = a draw). */
  winners() {
    const c = this.counts();
    const best = Math.max(...c);
    return c.map((v, p) => (v === best ? p : -1)).filter((p) => p >= 0);
  }

  get humanTurn() { return this.kinds[this.turn] === 'human'; }
  /** A human may act now. */
  isHuman() { return !this.over && this.humanTurn; }

  // ---------- geometry of the rules ----------
  /** All squares of the w x h rectangle at (x, y) are unclaimed. */
  free(x, y, w, h) {
    for (let cy = y; cy < y + h; cy++) {
      for (let cx = x; cx < x + w; cx++) if (this.own.has(this.cellKey(cx, cy))) return false;
    }
    return true;
  }

  /** The rectangle shares a side with territory (or the start lines) of player p. */
  adjacent(x, y, w, h, p) {
    const home = this.homeCells[p];
    for (let cy = y; cy < y + h; cy++) {
      for (let cx = x; cx < x + w; cx++) {
        if (home.has(this.cellKey(cx, cy))) return true;
        for (const [dx, dy] of SIDES) if (this.ownerAt(cx + dx, cy + dy) === p) return true;
      }
    }
    return false;
  }

  /** A walk may start on a node of the player's start lines or touching their squares, next to free ground. */
  validStart(nx, ny, p) {
    const cs = [[nx - 1, ny - 1], [nx, ny - 1], [nx - 1, ny], [nx, ny]]
      .filter(([x, y]) => x >= 0 && y >= 0 && x < this.W && y < this.H);
    const mine = this.homeNodes[p].has(this.nodeKey(nx, ny)) || cs.some(([x, y]) => this.ownerAt(x, y) === p);
    return mine && cs.some(([x, y]) => !this.own.has(this.cellKey(x, y)));
  }

  /** A walk starts on a boundary node, so one corner of the rectangle must be such a node. */
  canWalk(x, y, w, h, p) {
    return [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].some(([cx, cy]) => this.validStart(cx, cy, p));
  }

  /** Placements [x, y, w, h] of an area-n rectangle player p could really draw (sides 2..maxn). */
  options(n, p, firstOnly = false) {
    const out = [];
    for (let w = 2; w <= Math.floor(n / 2); w++) {
      const h = n / w;
      // sides stay inside the chosen multiplication table, as the asked product itself does
      if (!Number.isInteger(h) || h < 2 || w > this.maxn || h > this.maxn || w > this.W || h > this.H) continue;
      for (let y = 0; y <= this.H - h; y++) {
        for (let x = 0; x <= this.W - w; x++) {
          if (this.free(x, y, w, h) && this.adjacent(x, y, w, h, p) && this.canWalk(x, y, w, h, p)) {
            out.push([x, y, w, h]);
            if (firstOnly) return out;
          }
        }
      }
    }
    return out;
  }

  /** Products [a, b] (a <= b <= maxn) whose area fits somewhere for player p. */
  pairsFor(p) {
    const memo = new Map(); // several products share an area (2x6 and 3x4)
    const out = [];
    for (let a = 2; a <= this.maxn; a++) {
      for (let b = a; b <= this.maxn; b++) {
        const area = a * b;
        if (!memo.has(area)) memo.set(area, this.options(area, p, true).length > 0);
        if (memo.get(area)) out.push([a, b]);
      }
    }
    return out;
  }

  // ---------- turns ----------
  /**
   * Give the player on turn a question that fits somewhere; players with no room are skipped.
   * Returns { skipped: [players], over }. When nobody can move the game finishes.
   */
  nextQuestion() {
    const skipped = [];
    for (let attempt = 0; attempt < this.n; attempt++) {
      const p = this.turn;
      const pairs = this.pairsFor(p);
      if (pairs.length) {
        const pair = this.kinds[p] === 'human'
          ? weightedChoice(this.rng, pairs, pairs.map(([a, b]) => this.weight(a, b)))
          : choice(this.rng, pairs);
        this.pair = pair;
        this.target = pair[0] * pair[1];
        this.askedAt = this.now();
        this.pausedAt = null;
        return { skipped, over: false };
      }
      skipped.push(p);
      this.turn = (this.turn + 1) % this.n;
    }
    this.over = true;
    this.anchor = this.head = null;
    return { skipped, over: true };
  }

  /** Seconds the current question has been open, not counting pauses. */
  seconds() {
    return ((this.pausedAt ?? this.now()) - this.askedAt) / 1000;
  }

  /** Stop the question clock (heat map opened mid-game) and start it again. */
  pauseClock() {
    this.pausedAt ??= this.now();
  }

  resumeClock() {
    if (this.pausedAt !== null) this.askedAt += this.now() - this.pausedAt;
    this.pausedAt = null;
  }

  // ---------- the walk ----------
  /** Put the walk's anchor on a start node (human, own turn). Returns false if that node is not allowed. */
  startWalk(node) {
    if (!this.isHuman() || !this.validStart(node[0], node[1], this.turn)) return false;
    this.anchor = this.head = [node[0], node[1]];
    return true;
  }

  /** Set the walk directly (used by the computer players and tests). */
  setWalk(anchor, head = anchor) {
    this.anchor = [anchor[0], anchor[1]];
    this.head = [head[0], head[1]];
  }

  /** Move the walk's head one node (the walk goes across first, then up or down). */
  moveHead(dx, dy) {
    if (!this.anchor) return false;
    return this.setHead([this.head[0] + dx, this.head[1] + dy]);
  }

  /** Put the head on a node, clamped to the field. */
  setHead(node) {
    if (!this.anchor) return false;
    this.head = [clamp(node[0], 0, this.W), clamp(node[1], 0, this.H)];
    return true;
  }

  cancelWalk() { this.anchor = this.head = null; }

  /** The rectangle enclosed by the walk, or null. */
  walkRect() {
    if (!this.anchor) return null;
    const [ax, ay] = this.anchor;
    const [hx, hy] = this.head;
    return { x: Math.min(ax, hx), y: Math.min(ay, hy), w: Math.abs(hx - ax), h: Math.abs(hy - ay) };
  }

  /** Why a w x h rectangle at (x, y) cannot be submitted by the player on turn, or null. */
  problem({ x, y, w, h }) {
    if (w < 2 || h < 2) return 'thin';
    if (Math.max(w, h) > this.maxn) return 'long';
    if (!this.free(x, y, w, h)) return 'occupied';
    if (!this.adjacent(x, y, w, h, this.turn)) return 'detached';
    return null;
  }

  /** Why the rectangle being walked cannot be submitted, or null (also while it is still just a line). */
  walkProblem() {
    const r = this.walkRect();
    if (!r || r.w === 0 || r.h === 0) return null;
    return this.problem(r);
  }

  /**
   * Submit the walked rectangle. Returns
   *  { status: 'idle' }                      nothing to submit
   *  { status: 'rejected', reason }          not a legal rectangle ('flat', 'thin', 'long', 'occupied', 'detached'); the turn stays
   *  { status: 'played', who, correct, w, h, pair, target, next }  answered; the turn passed, `next` is nextQuestion()'s result
   */
  submit() {
    if (this.over || !this.anchor) return { status: 'idle' };
    const r = this.walkRect();
    if (r.w === 0 || r.h === 0) return { status: 'rejected', reason: 'flat' };
    const reason = this.problem(r);
    if (reason) return { status: 'rejected', reason };
    const who = this.turn;
    const { pair, target } = this;
    const correct = r.w * r.h === target;
    if (this.humanTurn && this.onAnswer) this.onAnswer(pair, correct, this.seconds());
    if (correct) {
      for (let cy = r.y; cy < r.y + r.h; cy++) for (let cx = r.x; cx < r.x + r.w; cx++) this.own.set(this.cellKey(cx, cy), who);
      this.rects.push({ ...r, owner: who });
    }
    this.anchor = this.head = null;
    this.turn = (this.turn + 1) % this.n;
    const next = this.nextQuestion();
    return { status: 'played', who, correct, w: r.w, h: r.h, pair, target, next };
  }
}
