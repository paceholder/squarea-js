// Plaid Racing: the computer player. Pure logic, no DOM.
//
// The computer knows the whole track in one respect: `Track.distAt` (moves to the finish) is its
// compass. It scores each legal move by a depth-limited search over its own future moves, then
// samples among the safe ones so it never drives the same line twice.
import { choice } from '../rng.js';
import { DIRS } from './track.js';

// depth: how many of its own moves it plans ahead; vmax: its speed cap; blunder: chance of a
// random move; temp: how loosely it picks among good moves (higher = more varied; a move that
// ends `temp` cells farther from the finish than the best one is picked about 1/e as often).
export const LEVELS = {
  Easy: { depth: 1, vmax: 4, blunder: 0.12, temp: 2.5 },
  Medium: { depth: 3, vmax: 8, blunder: 0.02, temp: 1.8 },
  Hard: { depth: 4, vmax: 10, blunder: 0.0, temp: 1.0 },
};

/** Best progress (negative distance to the finish) reachable in `depth` safe moves. */
export function value(track, x, y, d, v, depth, vmax) {
  if (depth === 0) return -track.distAt(x, y);
  let best = -1e9;
  for (let dd = -1; dd <= 1; dd++) {
    for (let dv = -1; dv <= 1; dv++) {
      const nd = (d + dd + 8) % 8, nv = v + dv;
      if (nv < 1 || nv > vmax) continue;
      // static simulation: other cars are ignored while planning
      const [dx, dy] = DIRS[nd];
      let crashed = false, finished = false, lx = x, ly = y;
      for (let i = 1; i <= nv; i++) {
        const nx = x + dx * i, ny = y + dy * i;
        if (!track.isInside(nx, ny)) {
          crashed = true;
          break;
        }
        lx = nx;
        ly = ny;
        if (nx >= track.fin && Math.abs(ny - track.finY) < 8) {
          finished = true;
          break;
        }
      }
      if (finished) return 1e6 + depth;
      if (crashed) continue;
      best = Math.max(best, value(track, lx, ly, nd, nv, depth - 1, vmax));
    }
  }
  return best;
}

function weightedChoice(rng, items, weights) {
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * Pick a move for the player on turn among `game.cands` (returns one of them, or null when there
 * is none). `level` is "Easy", "Medium" or "Hard".
 */
export function chooseMove(game, level = game.level, rng = game.rng) {
  const cfg = LEVELS[level];
  const fast = game.cands.filter((c) => c.v <= cfg.vmax);
  const cands = fast.length ? fast : game.cands;
  if (!cands.length) return null;
  if (rng() < cfg.blunder) return choice(rng, cands);
  const scored = [];
  for (const c of cands) {
    if (c.status === 'finish') return c;
    if (c.status === 'ok') {
      const val = value(game.track, c.last[0], c.last[1], c.d, c.v, cfg.depth - 1, cfg.vmax);
      if (val > -1e8) scored.push([val, c]); // -1e9 means "every continuation crashes"
    }
  }
  if (!scored.length) return choice(rng, cands); // nothing safe: any move (probably a crash)
  // Sample among the safe moves, favouring the better ones, so the computer does not drive the
  // same optimal line every time and cannot be followed move for move.
  const top = Math.max(...scored.map(([v]) => v));
  const weights = scored.map(([v]) => Math.exp((v - top) / cfg.temp));
  return weightedChoice(rng, scored.map(([, c]) => c), weights);
}
