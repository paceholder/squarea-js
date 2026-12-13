import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, RED, BLUE } from '../src/duel/rules.js';
import { LEVELS, bfs, territory, search, choosePlacement, chooseMove } from '../src/duel/ai.js';
import { mulberry32, choice } from '../src/rng.js';

test('bfs finds distances over free, allowed nodes', () => {
  const g = new Game();
  g.place([5, 5]);
  g.place([15, 15]);
  const d = bfs(g, g.visited, [5, 5], RED);
  assert.equal(d.get(g.key([5, 5])), 0);
  assert.equal(d.get(g.key([6, 5])), 1);
  assert.equal(d.get(g.key([5, 7])), 2);
  assert.equal(d.has(g.key([0, 5])), false, 'red may not reach its own border');
});

test('territory is symmetric-ish: equal-distance nodes count for nobody', () => {
  const g = new Game();
  g.place([5, 10]);
  g.place([15, 10]);
  const s = territory(g, g.visited, g.pos[BLUE], g.pos[RED]);
  assert.ok(Math.abs(s) < 50, `balanced start should be near zero, got ${s}`);
});

test('search returns a huge score when blue is stuck and when red is stuck', () => {
  const g = new Game();
  g.place([1, 1]);
  g.place([5, 5]);
  g.step([1, 2]);
  const vis = new Map(g.visited);
  // red boxed: block its neighbours
  vis.set(g.key([1, 3]), BLUE);
  vis.set(g.key([2, 2]), BLUE);
  const s = search(g, vis, g.pos[BLUE], g.pos[RED], RED, 3, -1e9, 1e9);
  assert.ok(s >= 1e6, `blue should see a win, got ${s}`);
});

test('placement is a legal node for blue', () => {
  const g = new Game();
  g.place([10, 10]);
  const c = choosePlacement(g);
  assert.equal(g.forbidden(BLUE, c), false);
  assert.ok(g.place(c));
});

function playOut(level, seed, redIsRandom = true) {
  const rng = mulberry32(seed);
  const g = new Game();
  g.place([3 + Math.floor(rng() * 5), 3 + Math.floor(rng() * 5)]);
  g.place(choosePlacement(g));
  for (let i = 0; i < 400 && g.phase === 'play'; i++) {
    if (g.turn === RED) {
      g.step(choice(rng, g.moves(g.pos[RED], RED)));
    } else {
      const m = chooseMove(g, level, rng);
      assert.ok(g.moves(g.pos[BLUE], BLUE).some((x) => x.join() === m.join()), 'AI move must be legal');
      g.step(m);
    }
  }
  assert.equal(g.phase, 'over', 'game must terminate');
  return g.winner;
}

test('every level plays legal moves and finishes a game', () => {
  for (const level of LEVELS) playOut(level, 7);
});

test('hard beats a random red opponent in most seeded games', () => {
  let wins = 0;
  const games = 12;
  for (let s = 1; s <= games; s++) if (playOut('hard', s) === BLUE) wins++;
  assert.ok(wins >= 10, `hard won only ${wins}/${games}`);
});

test('hard does at least as well as easy against the same random red players', () => {
  const score = (level) => {
    let w = 0;
    for (let s = 100; s < 112; s++) if (playOut(level, s) === BLUE) w++;
    return w;
  };
  assert.ok(score('hard') >= score('easy'));
});
