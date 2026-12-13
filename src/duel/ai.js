// The computer player for Plaid Duel (always plays blue). No DOM access.
import { N, BLUE, RED } from './rules.js';

export const LEVELS = ['easy', 'medium', 'hard'];
const BIG = 1e9;
const STUCK = 1e6; // score of a position where someone cannot move

/** Breadth-first distances from `start` over the nodes player p can still walk on. */
export function bfs(game, vis, start, p) {
  const dist = new Map([[game.key(start), 0]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i];
    const du = dist.get(game.key(u));
    for (const v of game.moves(u, p, vis)) {
      const kv = game.key(v);
      if (!dist.has(kv)) {
        dist.set(kv, du + 1);
        queue.push(v);
      }
    }
  }
  return dist;
}

/**
 * Voronoi territory: free nodes blue reaches strictly first minus those red reaches strictly first.
 * `a` is blue's head, `b` is red's head.
 */
export function territory(game, vis, a, b) {
  const da = bfs(game, vis, a, BLUE);
  const db = bfs(game, vis, b, RED);
  let s = 0;
  for (const [n, d] of da) if (!db.has(n) || d < db.get(n)) s++;
  for (const [n, d] of db) if (!da.has(n) || d < da.get(n)) s--;
  return s;
}

/**
 * Alpha-beta search. The score is from the computer's (blue's) viewpoint: the territory
 * difference at the leaves, +/-1e6 (adjusted by depth, so sooner wins are better) when someone is stuck.
 */
export function search(game, vis, me, opp, turn, depth, alpha, beta) {
  const mover = turn === BLUE ? me : opp;
  const opts = game.moves(mover, turn, vis);
  if (opts.length === 0) return turn === BLUE ? -STUCK - depth : STUCK + depth;
  if (depth === 0) return territory(game, vis, me, opp);
  if (turn === BLUE) {
    let val = -BIG;
    for (const m of opts) {
      const km = game.key(m);
      vis.set(km, BLUE);
      val = Math.max(val, search(game, vis, m, opp, RED, depth - 1, alpha, beta));
      vis.delete(km);
      alpha = Math.max(alpha, val);
      if (alpha >= beta) break;
    }
    return val;
  }
  let val = BIG;
  for (const m of opts) {
    const km = game.key(m);
    vis.set(km, RED);
    val = Math.min(val, search(game, vis, me, m, BLUE, depth - 1, alpha, beta));
    vis.delete(km);
    beta = Math.min(beta, val);
    if (alpha >= beta) break;
  }
  return val;
}

/** Where blue puts its start dot: near the middle, shifted away from red's usual corner. */
export function choosePlacement(game) {
  let c = [Math.floor(N / 2) + 3, Math.floor(N / 2) + 3];
  while (game.visited.has(game.key(c)) || game.forbidden(BLUE, c)) c = [c[0] - 1, c[1]];
  return c;
}

/** Blue's next step at the given level, or null when it cannot move. */
export function chooseMove(game, level, rng) {
  const opts = game.moves(game.pos[BLUE], BLUE);
  if (opts.length === 0) return null;
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (level === 'easy') {
    // random, but never straight into a dead end when that can be avoided
    const roomy = opts.filter((m) => {
      const vis = new Map(game.visited);
      vis.set(game.key(m), BLUE);
      return game.moves(m, BLUE, vis).length > 0;
    });
    return pick(roomy.length ? roomy : opts);
  }
  const depth = level === 'medium' ? 1 : 4; // medium: own move only; hard: my move, your reply, twice
  let best = [];
  let bestScore = -BIG;
  for (const m of opts) {
    const vis = new Map(game.visited);
    vis.set(game.key(m), BLUE);
    const sc = search(game, vis, m, game.pos[RED], RED, depth - 1, -BIG, BIG);
    if (sc > bestScore) {
      best = [m];
      bestScore = sc;
    } else if (sc === bestScore) {
      best.push(m);
    }
  }
  return pick(best);
}
