// The computer players of Area Duel. Pure logic: it only decides what to do; the UI animates it.
import { randInt } from '../rng.js';

// err: chance of a deliberately wrong answer; block: weight of grabbing squares next to the
// opponents; near: weight of staying close to them; noise: randomness of the choice.
export const LEVELS = {
  easy: { err: 0.35, block: 0, near: 0, noise: 6 },
  medium: { err: 0.15, block: 3, near: 0.15, noise: 2 },
  hard: { err: 0.05, block: 5, near: 0.25, noise: 0.5 },
};

/**
 * Plan the move of the computer player on turn. Returns
 *   { rect: {x, y, w, h}, anchor: [x, y], steps: [[x, y], [x, y]], wrong }
 * where the walk goes from `anchor` across to steps[0] and then up or down to steps[1], or null
 * when there is nothing to play. `wrong` marks a deliberate slip (a legal rectangle of the wrong
 * area). `level` is a LEVELS key or a custom { err, block, near, noise } object.
 */
export function planBotMove(game, rng = game.rng, level = game.level) {
  const lv = typeof level === 'string' ? LEVELS[level] : level;
  const p = game.turn;
  let opts = game.options(game.target, p);
  if (!opts.length) return null;
  let wrong = false;

  if (rng() < lv.err) {
    // A slip: a rectangle that touches its territory and fits, but has the wrong area. Its sides
    // stay within the table limit, otherwise the game would reject it and the computer would be stuck.
    const maxSide = Math.min(6, game.maxn);
    for (let i = 0; i < 80; i++) {
      const w = randInt(rng, 2, maxSide);
      const h = randInt(rng, 2, maxSide);
      const x = randInt(rng, 0, game.W - w);
      const y = randInt(rng, 0, game.H - h);
      if (w * h !== game.target && game.free(x, y, w, h) && game.adjacent(x, y, w, h, p)) {
        opts = [[x, y, w, h]];
        wrong = true;
        break;
      }
    }
  }

  // Prefer rectangles that grab free squares next to the opponents' territory (or start lines).
  const foes = [];
  for (let q = 0; q < game.n; q++) if (q !== p) foes.push(q);
  const front = new Set();
  for (const [key, owner] of game.own) {
    if (!foes.includes(owner)) continue;
    const x = key % game.W;
    const y = Math.floor(key / game.W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < game.W && ny < game.H && !game.own.has(game.cellKey(nx, ny))) {
        front.add(game.cellKey(nx, ny));
      }
    }
  }
  for (const q of foes) for (const k of game.homeCells[q]) if (!game.own.has(k)) front.add(k);

  const score = ([x, y, w, h]) => {
    let grab = 0;
    for (let cy = y; cy < y + h; cy++) for (let cx = x; cx < x + w; cx++) if (front.has(game.cellKey(cx, cy))) grab++;
    const near = Math.min(...foes.map((q) => Math.abs(x + w / 2 - game.corners[q][0]) + Math.abs(y + h / 2 - game.corners[q][1])));
    return grab * lv.block - near * lv.near + rng() * lv.noise;
  };
  let best = opts[0];
  let bestScore = -Infinity;
  for (const o of opts) {
    const s = score(o);
    if (s > bestScore) {
      best = o;
      bestScore = s;
    }
  }

  const [x, y, w, h] = best;
  // the walk starts at a corner that is a valid start node, and ends at the opposite corner
  const corners = [[x, y, x + w, y + h], [x + w, y, x, y + h], [x, y + h, x + w, y], [x + w, y + h, x, y]];
  const [ax, ay, ox, oy] = corners.find((c) => game.validStart(c[0], c[1], p)) || corners[0];
  return { rect: { x, y, w, h }, anchor: [ax, ay], steps: [[ox, ay], [ox, oy]], wrong: w * h !== game.target };
}
