import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/rng.js';
import { Track } from '../src/racing/track.js';
import { Game, MAXV, simMove, roundHalfEven, DIRS } from '../src/racing/rules.js';

/** An open 100x100 field with a finish line at column 90 (heading east is "down the track"). */
function openField(band = [0, 100]) {
  return {
    W: 100, H: 100, fin: 90, finY: 50,
    startNodes: [[2, 48], [2, 49], [2, 50], [2, 51], [2, 52]],
    isInside: (x, y) => x >= 0 && x <= 100 && y >= band[0] && y <= band[1],
    headingAt: () => 0,
    distAt: (x) => Math.max(0, 90 - x),
  };
}

function gameOn(track, n = 1, opts = {}) {
  const g = new Game(mulberry32(1));
  g.start(n, { track, ...opts });
  return g;
}

/** Put the player on turn somewhere with a given heading and speed (no restart). */
function place(g, idx, pos, dir = 0, speed = 5) {
  const p = g.players[idx];
  Object.assign(p, { pos, dir, speed, restart: false });
  g.beginTurn();
}

test('top speed is 10', () => assert.equal(MAXV, 10));

test('roundHalfEven rounds halves to the even neighbour like Python', () => {
  assert.deepEqual([0.5, 1.5, 2.5, 3.5, 4.5, 2.4, 2.6].map(roundHalfEven), [0, 2, 2, 4, 4, 2, 3]);
});

test('simMove: ok, crash, blocked and finish', () => {
  const t = openField([40, 60]);
  const ok = simMove(t, [10, 50], 0, 4);
  assert.equal(ok.status, 'ok');
  assert.deepEqual(ok.path, [[10, 50], [11, 50], [12, 50], [13, 50], [14, 50]]);
  assert.deepEqual(ok.last, [14, 50]);

  // heading south-east at y=58 leaves the band after 3 cells (y=61)
  const crash = simMove(t, [10, 58], 1, 6);
  assert.equal(crash.status, 'crash');
  assert.deepEqual(crash.last, [13, 61]);
  assert.deepEqual(crash.path.at(-1), [12, 60], 'path ends at the last good cell');

  const blocked = simMove(t, [10, 50], 0, 5, [[13, 50]]);
  assert.equal(blocked.status, 'blocked');
  assert.deepEqual(blocked.last, [13, 50]);
  assert.deepEqual(blocked.path.at(-1), [12, 50]);

  const fin = simMove(t, [88, 50], 0, 6);
  assert.equal(fin.status, 'finish');
  assert.deepEqual(fin.last, [90, 50], 'stops at the first cell on the finish line');
  assert.equal(fin.path.length, 3);
  assert.equal(simMove(t, [88, 20], 0, 6).status, 'crash', 'the finish row is limited to +-7 of finY');
});

test('simMove: touching a car is blocked only where the car is, not beyond', () => {
  const t = openField();
  assert.equal(simMove(t, [10, 50], 0, 2, [[13, 50]]).status, 'ok');
  assert.equal(simMove(t, [10, 50], 0, 3, [[13, 50]]).status, 'blocked');
});

test('candidates: same heading or 45 degrees, speed -1/0/+1', () => {
  const g = gameOn(openField());
  place(g, 0, [20, 50], 2, 5); // heading south
  assert.equal(g.cands.length, 9);
  assert.deepEqual([...new Set(g.cands.map((c) => c.d))].sort(), [1, 2, 3]);
  assert.deepEqual([...new Set(g.cands.map((c) => c.v))].sort(), [4, 5, 6]);
  const c = g.cands.find((x) => x.d === 3 && x.v === 6);
  assert.deepEqual(c.dest, [20 + DIRS[3][0] * 6, 50 + DIRS[3][1] * 6]);
  assert.equal(c.path.length, 7);
});

test('candidates: headings wrap around (north-east is next to east)', () => {
  const g = gameOn(openField());
  place(g, 0, [20, 50], 0, 3);
  assert.deepEqual([...new Set(g.cands.map((c) => c.d))].sort(), [0, 1, 7]);
});

test('candidates: the speed never drops below 1 or exceeds the top speed', () => {
  const g = gameOn(openField());
  place(g, 0, [20, 50], 0, 1);
  assert.deepEqual([...new Set(g.cands.map((c) => c.v))].sort(), [1, 2]);
  place(g, 0, [20, 50], 0, MAXV);
  assert.deepEqual([...new Set(g.cands.map((c) => c.v))].sort((a, b) => a - b), [MAXV - 1, MAXV]);
  assert.ok(g.cands.every((c) => c.v <= MAXV));
});

test('candidates: after the start or a crash the move is exactly one cell', () => {
  const g = gameOn(openField());
  assert.ok(g.players[0].restart);
  assert.equal(g.cands.length, 3);
  assert.ok(g.cands.every((c) => c.v === 1));
  assert.deepEqual([...new Set(g.cands.map((c) => c.d))].sort(), [0, 1, 7]);
});

test('candidates: moves through another car are not offered, crossing its trail is fine', () => {
  const g = gameOn(openField(), 2);
  g.players[1].pos = [24, 50]; // 4 cells ahead of the car on turn
  place(g, 0, [20, 50], 0, 4);
  const east = g.cands.filter((c) => c.d === 0).map((c) => c.v).sort();
  assert.deepEqual(east, [3], 'speeds 4 and 5 would touch the car at distance 4');
  assert.equal(g.cands.filter((c) => c.d !== 0).length, 6, 'other headings are free');
  g.players[1].trail.push([[21, 50], [22, 50]]); // an old trail does not block
  g.beginTurn();
  assert.equal(g.cands.filter((c) => c.d === 0).length, 1);
});

test('candidates: a finishing move is shown at the finish line, inside the sheet', () => {
  let finishing = 0, destOutside = 0;
  for (let seed = 0; seed < 25; seed++) {
    const t = new Track(mulberry32(seed + 40), 57, 39);
    const g = gameOn(t);
    for (let x = t.fin - 5; x < t.fin; x++) {
      for (let y = Math.round(t.finY) - 6; y <= Math.round(t.finY) + 6; y++) {
        if (!t.isInside(x, y)) continue;
        for (const dir of [0, 1, 7]) {
          for (const speed of [8, 9, 10]) {
            place(g, 0, [x, y], dir, speed);
            for (const c of g.cands.filter((k) => k.status === 'finish')) {
              finishing++;
              assert.deepEqual(c.show, c.last, 'shown where it ends');
              assert.ok(t.isInside(c.show[0], c.show[1]));
              assert.ok(c.show[0] >= 0 && c.show[0] <= t.W && c.show[1] >= 0 && c.show[1] <= t.H);
              if (c.dest[0] > t.W) destOutside++;
            }
          }
        }
      }
    }
  }
  assert.ok(finishing > 500, `plenty of finishing moves checked (${finishing})`);
  assert.ok(destOutside > 0, 'the bug case (dest beyond the sheet) really occurs');
});

test('play: a normal move updates the car, the trail and the turn', () => {
  const g = gameOn(openField(), 2);
  place(g, 0, [20, 50], 0, 3);
  const c = g.cands.find((k) => k.d === 1 && k.v === 4);
  g.play(c);
  const p = g.players[0];
  assert.deepEqual(p.pos, [24, 54]);
  assert.deepEqual([p.dir, p.speed, p.turns, p.restart], [1, 4, 1, false]);
  assert.deepEqual(p.trail[0].slice(-4), c.path.slice(1));
  assert.ok(p.stops.has('24,54'));
  assert.equal(g.turn, 1);
  assert.equal(g.fresh, false);
  assert.equal(g.event, null);
});

test('play: a crash goes back to the last good cell, restarts at speed 1 and is reported', () => {
  const t = new Track(mulberry32(9), 57, 39);
  const g = gameOn(t);
  g.players[0].restart = false;
  g.players[0].speed = 3;
  g.players[0].dir = 4; // face the start wall (west)
  g.beginTurn();
  const c = g.cands.find((k) => k.status === 'crash');
  assert.ok(c, 'heading backwards off the start line crashes');
  const before = g.players[0].trail.length;
  g.play(c);
  const p = g.players[0];
  assert.equal(p.crashes, 1);
  assert.deepEqual(p.hits, [c.last]);
  assert.equal(p.speed, 1);
  assert.equal(p.restart, true);
  assert.ok(t.isInside(p.pos[0], p.pos[1]));
  assert.equal(p.trail.length, before + 1, 'a new trail stretch starts after the crash');
  assert.deepEqual(g.event, { type: 'crash', player: 0 });
  assert.ok(g.cands.every((k) => k.v === 1), 'one cell after a crash');
});

test('play: the first car over the finish line wins at once', () => {
  const g = gameOn(openField(), 2);
  place(g, 0, [85, 50], 0, 6);
  const c = g.cands.find((k) => k.status === 'finish' && k.d === 0);
  g.play(c);
  assert.equal(g.over, true);
  assert.equal(g.winner, g.players[0]);
  assert.deepEqual(g.players[0].pos, [90, 50]);
  assert.equal(g.turn, 0, 'the turn does not move on');
  assert.deepEqual(g.cands, []);
});

test('turns rotate through 1, 2 and 3 players', () => {
  for (const n of [1, 2, 3]) {
    const g = gameOn(openField(), n);
    const seen = [];
    for (let i = 0; i < n * 2; i++) {
      seen.push(g.turn);
      g.play(g.cands.find((c) => c.status === 'ok'));
    }
    assert.deepEqual(seen, Array.from({ length: n * 2 }, (_, i) => i % n));
  }
});

test('cars start on distinct nodes of the start line', () => {
  const t = new Track(mulberry32(11), 57, 39);
  for (const n of [1, 2, 3]) {
    const g = gameOn(t, n);
    const keys = g.players.map((p) => p.pos.join());
    assert.equal(new Set(keys).size, n);
    for (const p of g.players) assert.ok(t.startNodes.some((s) => s[0] === p.pos[0] && s[1] === p.pos[1]));
  }
});

test('a player whose moves are all blocked skips the turn and restarts at speed 1', () => {
  const g = gameOn(openField(), 3);
  const real = g.sim.bind(g);
  // player 1 can never move: every simulated move of theirs is blocked
  g.sim = (pos, d, v, isStatic) => (g.turn === 1 ? { status: 'blocked', path: [pos], last: pos } : real(pos, d, v, isStatic));
  g.players[1].restart = false;
  g.play(g.cands.find((c) => c.status === 'ok')); // player 0 moves, so player 1 is up and gets skipped
  assert.equal(g.turn, 2, 'passes to the next player');
  assert.equal(g.players[1].restart, true);
  assert.deepEqual(g.event, { type: 'blocked', player: 1 });
  assert.ok(g.cands.length > 0, 'the next player has moves');
});

test('skipping cannot loop forever when every player is blocked', () => {
  const g = gameOn(openField(), 2);
  g.sim = (pos) => ({ status: 'blocked', path: [pos], last: pos });
  g.beginTurn(); // must return
  assert.deepEqual(g.cands, []);
  assert.equal(g.over, false);
});

test('is a computer: only the players after Red, and only when asked', () => {
  const g = gameOn(openField(), 3, { computers: true, level: 'Hard' });
  assert.deepEqual([0, 1, 2].map((i) => g.isPc(i)), [false, true, true]);
  assert.equal(g.level, 'Hard');
  const h = gameOn(openField(), 3, { computers: false });
  assert.deepEqual([0, 1, 2].map((i) => h.isPc(i)), [false, false, false]);
});
