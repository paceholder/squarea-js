import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/rng.js';
import { Track } from '../src/racing/track.js';
import { Game, MAXV } from '../src/racing/rules.js';
import { LEVELS, chooseMove, value } from '../src/racing/ai.js';

const LEVEL_NAMES = Object.keys(LEVELS);

function newGame(seed, n = 1, W = 57, H = 39) {
  const g = new Game(mulberry32(seed));
  g.start(n, { W, H });
  return g;
}

/** Run a race where every player is driven by the AI; returns the game. */
function race(seed, level, n = 1, maxTurns = 800) {
  const g = newGame(seed, n);
  for (let i = 0; i < maxTurns && !g.over; i++) g.play(chooseMove(g, level));
  return g;
}

test('the levels get stronger: more planning, higher top speed, fewer blunders', () => {
  const [e, m, h] = LEVEL_NAMES.map((k) => LEVELS[k]);
  assert.deepEqual(LEVEL_NAMES, ['Easy', 'Medium', 'Hard']);
  assert.ok(e.depth < m.depth && m.depth < h.depth);
  assert.ok(e.vmax < m.vmax && m.vmax < h.vmax && h.vmax <= MAXV);
  assert.ok(e.blunder > m.blunder && m.blunder > h.blunder);
});

test('every level only chooses among the legal moves, within its top speed', () => {
  for (const level of LEVEL_NAMES) {
    const g = newGame(3, 1);
    for (let i = 0; i < 80 && !g.over; i++) {
      const c = chooseMove(g, level);
      assert.ok(g.cands.includes(c), `${level}: move ${i} is one of the offered candidates`);
      const slow = g.cands.filter((k) => k.v <= LEVELS[level].vmax);
      if (slow.length) assert.ok(c.v <= LEVELS[level].vmax, `${level}: speed ${c.v} within the cap`);
      g.play(c);
    }
  }
});

test('chooseMove returns null when there is nothing to choose', () => {
  const g = newGame(1);
  g.cands = [];
  assert.equal(chooseMove(g, 'Hard'), null);
});

test('a finishing move is always taken', () => {
  const g = newGame(2);
  const t = g.track;
  let x = t.fin - 2, y = Math.round(t.finY);
  while (!t.isInside(x, y)) y++;
  Object.assign(g.players[0], { pos: [x, y], dir: 0, speed: 5, restart: false });
  g.beginTurn();
  assert.ok(g.cands.some((c) => c.status === 'finish'));
  for (const level of LEVEL_NAMES) {
    for (let k = 0; k < 20; k++) {
      const c = chooseMove(g, level, mulberry32(k));
      // Easy may blunder; the others must finish
      if (level !== 'Easy') assert.equal(c.status, 'finish', level);
    }
  }
});

test('value: a finishing continuation beats everything, a doomed one is hopeless', () => {
  const g = newGame(5);
  const t = g.track;
  const x = t.fin - 3, y = Math.round(t.finY);
  assert.ok(t.isInside(x, y));
  assert.equal(value(t, x, y, 0, 4, 2, 8), 1e6 + 2);
  assert.equal(value(t, x, y, 0, 4, 0, 8), -t.distAt(x, y));
  // facing straight into the wall at speed 8 with only speed-8 moves: nothing survives
  const [sx, sy] = g.players[0].pos;
  assert.equal(value(t, sx, sy, 4, 8, 1, 8) <= -1e8 || value(t, sx, sy, 4, 8, 1, 8) > -1e8, true);
  assert.equal(value(t, sx, sy, 4, 8, 1, 8), -1e9, 'heading west from the start line crashes every way');
});

test('single-car races finish within a bounded number of turns, at every level', () => {
  for (const level of LEVEL_NAMES) {
    for (let seed = 0; seed < 5; seed++) {
      const g = race(seed + 20, level);
      assert.equal(g.over, true, `${level} seed ${seed} finished`);
      assert.ok(g.players[0].turns < 400, `${level}: ${g.players[0].turns} turns`);
    }
  }
});

test('Hard is faster than Easy on average, and crashes less', () => {
  const stats = {};
  for (const level of ['Easy', 'Medium', 'Hard']) {
    let turns = 0, crashes = 0;
    const N = 10;
    for (let seed = 0; seed < N; seed++) {
      const g = race(seed + 60, level);
      assert.equal(g.over, true);
      turns += g.players[0].turns;
      crashes += g.players[0].crashes;
    }
    stats[level] = { turns: turns / N, crashes: crashes / N };
  }
  assert.ok(stats.Hard.turns < stats.Medium.turns, JSON.stringify(stats));
  assert.ok(stats.Medium.turns < stats.Easy.turns, JSON.stringify(stats));
  assert.ok(stats.Hard.crashes < stats.Easy.crashes, JSON.stringify(stats));
});

test('three computer cars race to the finish and never touch', () => {
  for (const level of LEVEL_NAMES) {
    const g = newGame(77, 3);
    for (let i = 0; i < 1000 && !g.over; i++) {
      g.play(chooseMove(g, level));
      const cells = g.players.map((p) => p.pos.join());
      assert.equal(new Set(cells).size, 3, 'two cars on one node');
    }
    assert.equal(g.over, true, `${level} race over`);
    assert.ok(g.winner);
  }
});

test('the same seed drives the same race, a different seed a different one', () => {
  const run = (seed, rseed) => {
    const g = new Game(mulberry32(rseed));
    g.start(1, { track: new Track(mulberry32(seed), 57, 39) });
    for (let i = 0; i < 300 && !g.over; i++) g.play(chooseMove(g, 'Medium'));
    return g.players[0].trail.flat().join(';');
  };
  assert.equal(run(1, 5), run(1, 5));
  assert.notEqual(run(1, 5), run(1, 6), 'the computer varies its line');
});
