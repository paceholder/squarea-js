import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, fieldLayout, boardPad, CELL, PAD, MIN_W, MIN_H, MAX_W, MAX_H } from '../src/area/rules.js';
import { playerName, outcomeText } from '../src/area/strings.js';
import { mulberry32, choice } from '../src/rng.js';

function newGame(mode = 'hh', { maxn = 10, W = 20, H = 14, seed = 1, ...rest } = {}) {
  const g = new Game({ rng: mulberry32(seed), ...rest });
  g.newGame({ mode, maxn, W, H });
  return g;
}

/** The player on turn plays a random legal, correct rectangle (the way a scripted human would). */
function correctMove(g, rng) {
  const [x, y, w, h] = choice(rng, g.options(g.target, g.turn));
  const p = g.turn;
  const cs = [[x, y, x + w, y + h], [x + w, y, x, y + h], [x, y + h, x + w, y], [x + w, y + h, x, y]];
  const [ax, ay, ox, oy] = cs.find((c) => g.validStart(c[0], c[1], p));
  g.setWalk([ax, ay], [ox, oy]);
  return g.submit();
}

const startNodes = (g, p) => {
  const out = [];
  for (let y = 0; y <= g.H; y++) for (let x = 0; x <= g.W; x++) if (g.validStart(x, y, p)) out.push([x, y]);
  return out;
};

// ---------- field layout ----------
test('fieldLayout: a medium board keeps 32 px squares like the desktop game', () => {
  const { cell, W, H } = fieldLayout(1100, 700);
  assert.equal(cell, CELL);
  assert.equal(boardPad(1100, 700), PAD);
  assert.equal(W, Math.floor((1100 - 2 * PAD) / CELL));
  assert.equal(H, Math.floor((700 - 2 * PAD) / CELL));
});

test('fieldLayout: on big screens the squares grow so the board has no empty margins', () => {
  for (const [cw, ch] of [[1500, 800], [1900, 1000], [3000, 1300]]) {
    const { cell, W, H } = fieldLayout(cw, ch);
    assert.ok(cell > CELL, `${cw}x${ch}: squares should grow`);
    assert.ok(W <= MAX_W && H <= MAX_H);
    const pad = boardPad(cw, ch);
    assert.ok(W * cell <= cw - 2 * pad + 1e-6 && H * cell <= ch - 2 * pad + 1e-6, `${cw}x${ch}: fits`);
    const spare = Math.min(cw - 2 * pad - W * cell, ch - 2 * pad - H * cell);
    assert.ok(spare < cell, `${cw}x${ch}: no empty margin of a whole square or more in the limiting direction`);
  }
});

test('fieldLayout: a phone-sized board is filled in both directions (the minimum width must not leave a gap below)', () => {
  for (const [cw, ch] of [[354, 366], [354, 452], [330, 300], [360, 560]]) {
    const { cell, W, H } = fieldLayout(cw, ch);
    const pad = boardPad(cw, ch);
    assert.ok(W * cell <= cw - 2 * pad + 1e-6 && H * cell <= ch - 2 * pad + 1e-6, `${cw}x${ch}: fits`);
    assert.ok(cw - 2 * pad - W * cell < cell, `${cw}x${ch}: no spare column`);
    assert.ok(ch - 2 * pad - H * cell < cell, `${cw}x${ch}: no spare row (got ${W}x${H} at ${cell.toFixed(1)}px)`);
  }
});

test('fieldLayout: small boards get the minimum field with smaller squares that fit; hidden gives the default', () => {
  const { cell, W, H } = fieldLayout(320, 330);
  assert.ok(W >= MIN_W && H >= MIN_H && cell < CELL);
  const pad = boardPad(320, 330);
  assert.ok(pad < PAD && pad >= 10, 'small boards get a smaller margin');
  assert.ok(W * cell <= 320 - 2 * pad + 1e-6 && H * cell <= 330 - 2 * pad + 1e-6);
  assert.deepEqual(fieldLayout(0, 0), { cell: CELL, W: MIN_W, H: MIN_H });
});

// ---------- start lines and seating ----------
test('two players: bases are two short lines at opposite corners and there are no start squares', () => {
  const g = newGame('hh');
  assert.equal(g.n, 2);
  assert.equal(g.own.size, 0);
  assert.deepEqual(g.corners, [[0, 0, 1, 1], [20, 14, -1, -1]]);
  assert.deepEqual(startNodes(g, 0), [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]].sort((a, b) => a[1] - b[1] || a[0] - b[0]));
  assert.deepEqual(startNodes(g, 1), [[18, 14], [19, 14], [20, 14], [20, 12], [20, 13]].sort((a, b) => a[1] - b[1] || a[0] - b[0]));
});

test('three players: Green sits at the top-right corner; modes give the right seats', () => {
  const g = newGame('hhc');
  assert.equal(g.n, 3);
  assert.deepEqual(g.kinds, ['human', 'human', 'bot']);
  assert.deepEqual(startNodes(g, 2), [[20, 0], [19, 0], [18, 0], [20, 1], [20, 2]].sort((a, b) => a[1] - b[1] || a[0] - b[0]));
  assert.deepEqual(newGame('hcc').kinds, ['human', 'bot', 'bot']);
  assert.deepEqual(newGame('hc').kinds, ['human', 'bot']);
});

test('names: You against computers, colours otherwise, computers numbered when there are two', () => {
  assert.deepEqual([0, 1].map((p) => playerName(newGame('hh'), p)), ['Red', 'Blue']);
  assert.deepEqual([0, 1].map((p) => playerName(newGame('hc'), p)), ['You', 'Computer']);
  assert.deepEqual([0, 1, 2].map((p) => playerName(newGame('hhc'), p)), ['Red', 'Blue', 'Computer']);
  assert.deepEqual([0, 1, 2].map((p) => playerName(newGame('hcc'), p)), ['You', 'Computer 1', 'Computer 2']);
});

// ---------- touching rule ----------
test('adjacent: a rectangle on a start line touches; a far one or a diagonal-only one does not', () => {
  const g = newGame('hh');
  assert.equal(g.adjacent(0, 0, 3, 4, 0), true, 'covers the home cell');
  assert.equal(g.adjacent(8, 8, 3, 3, 0), false);
  g.own.set(g.cellKey(5, 5), 0); // red has one square in the middle
  assert.equal(g.adjacent(6, 5, 2, 2, 0), true, 'shares a side with it');
  assert.equal(g.adjacent(6, 6, 2, 2, 0), false, 'touches only diagonally');
  assert.equal(g.adjacent(6, 5, 2, 2, 1), false, 'but not for the other player');
});

test('validStart: boundary nodes of own squares next to free ground', () => {
  const g = newGame('hh');
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) g.own.set(g.cellKey(x, y), 0);
  assert.equal(g.validStart(4, 0, 0), true, 'on the right edge of red’s block');
  assert.equal(g.validStart(2, 1, 0), false, 'inside the block: no free ground around it');
  assert.equal(g.validStart(4, 0, 1), false, 'not blue’s');
});

// ---------- which questions are offered ----------
test('options: every offered placement is free, touches, has a walkable corner and the right area/sides', () => {
  const rng = mulberry32(3);
  for (const maxn of [5, 7, 10]) {
    const g = newGame('hhc', { maxn, W: 22, H: 16, seed: maxn });
    for (let turn = 0; turn < 14 && !g.over; turn++) {
      for (const p of [0, 1, 2]) {
        for (const [a, b] of [[2, 3], [3, 4], [2, maxn], [maxn, maxn]]) {
          const n = a * b;
          for (const [x, y, w, h] of g.options(n, p)) {
            assert.ok(g.free(x, y, w, h) && g.adjacent(x, y, w, h, p), 'free and touching');
            assert.ok(g.canWalk(x, y, w, h, p), 'a corner is a valid start (regression: unanswerable questions)');
            assert.equal(w * h, n);
            assert.ok(w >= 2 && h >= 2 && w <= maxn && h <= maxn, `sides within 2..${maxn}`);
          }
        }
      }
      correctMove(g, rng);
    }
  }
});

test('options: sides never exceed the table limit, so 12 on the "up to 5" table has no 2x6', () => {
  const g = newGame('hh', { maxn: 5 });
  const shapes = new Set(g.options(12, 0).map(([, , w, h]) => `${w}x${h}`));
  assert.deepEqual([...shapes].sort(), ['3x4', '4x3']);
  assert.deepEqual(g.options(7, 0), [], 'primes cannot be built from sides >= 2');
});

test('only products whose area fits for the player are asked', () => {
  const g = newGame('hh', { maxn: 10, W: 12, H: 9 });
  for (const [a, b] of g.pairsFor(0)) assert.ok(g.options(a * b, 0).length > 0);
  assert.ok(g.pairsFor(0).length > 20);
});

// ---------- walking and submitting ----------
test('startWalk only accepts valid start nodes, and only on a human’s turn', () => {
  const g = newGame('hc');
  assert.equal(g.startWalk([5, 5]), false);
  assert.equal(g.startWalk([1, 0]), true);
  assert.deepEqual(g.anchor, [1, 0]);
  g.turn = 1; // the computer's turn
  g.cancelWalk();
  assert.equal(g.startWalk([20, 14]), false);
});

test('moveHead moves one node at a time and stays inside the field', () => {
  const g = newGame('hh');
  g.startWalk([0, 0]);
  g.moveHead(-1, 0);
  assert.deepEqual(g.head, [0, 0]);
  g.moveHead(1, 0); g.moveHead(0, 1);
  assert.deepEqual(g.head, [1, 1]);
  g.setHead([99, 99]);
  assert.deepEqual(g.head, [g.W, g.H]);
});

test('a stripe (a side of 1) is rejected, is a walk problem, and does not end the turn', () => {
  const g = newGame('hh');
  g.target = 6; g.pair = [2, 3];
  g.setWalk([0, 0], [1, 6]);
  assert.equal(g.walkProblem(), 'thin');
  assert.deepEqual(g.submit(), { status: 'rejected', reason: 'thin' });
  assert.equal(g.turn, 0);
  g.setWalk([0, 0], [0, 6]);
  assert.equal(g.walkProblem(), null, 'a plain line is not a problem yet');
  assert.deepEqual(g.submit(), { status: 'rejected', reason: 'flat' });
});

test('too-long sides, occupied squares and detached rectangles are rejected with a reason', () => {
  const g = newGame('hh', { maxn: 5 });
  g.target = 12; g.pair = [3, 4];
  g.setWalk([0, 0], [6, 2]);
  assert.equal(g.walkProblem(), 'long');
  assert.equal(g.submit().reason, 'long');
  g.setWalk([8, 8], [11, 12]);
  assert.equal(g.submit().reason, 'detached');
  g.own.set(g.cellKey(1, 1), 1);
  g.setWalk([0, 0], [3, 4]);
  assert.equal(g.submit().reason, 'occupied');
  g.own.delete(g.cellKey(1, 1));
  g.setWalk([0, 0], [3, 4]);
  assert.equal(g.walkProblem(), null);
});

test('a correct answer claims the squares and passes the turn; a wrong one just passes it', () => {
  const answers = [];
  const g = newGame('hh', { onAnswer: (pair, ok) => answers.push([pair, ok]) });
  g.target = 12; g.pair = [3, 4];
  g.setWalk([0, 0], [3, 4]);
  const r = g.submit();
  assert.equal(r.status, 'played');
  assert.equal(r.correct, true);
  assert.equal(g.count(0), 12);
  assert.equal(g.rects.length, 1);
  assert.equal(g.turn, 1);
  assert.deepEqual(answers, [[[3, 4], true]]);
  // blue answers wrongly: 4x4 = 16, not the asked area
  g.target = 12; g.pair = [3, 4];
  g.setWalk([20, 14], [16, 10]);
  const w = g.submit();
  assert.equal(w.correct, false);
  assert.equal(g.count(1), 0);
  assert.equal(g.turn, 0);
  assert.deepEqual(answers[1], [[3, 4], false]);
});

test('computer answers are not recorded as human answers', () => {
  const answers = [];
  const g = newGame('hc', { onAnswer: (...a) => answers.push(a) });
  g.turn = 1;
  g.target = 6; g.pair = [2, 3];
  g.setWalk([20, 14], [18, 11]);
  g.submit();
  assert.equal(answers.length, 0);
});

// ---------- skipping, finishing ----------
test('a player with no room is skipped; the others carry on', () => {
  const g = newGame('hh', { W: 12, H: 9 });
  // red owns everything except a free 4x4 block at its own corner: blue has nowhere to go
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (x >= 4 || y >= 4) g.own.set(g.cellKey(x, y), 0);
  g.turn = 1;
  const r = g.nextQuestion();
  assert.deepEqual(r, { skipped: [1], over: false });
  assert.equal(g.turn, 0);
  assert.ok(g.options(g.target, 0).length > 0);
});

test('the game ends when nobody can move; most squares wins, equal squares is a draw', () => {
  const g = newGame('hh', { W: 12, H: 9 });
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) g.own.set(g.cellKey(x, y), x < 6 ? 0 : 1);
  g.own.set(g.cellKey(0, 0), 1); // blue takes one of red's squares, so the counts differ
  const r = g.nextQuestion();
  assert.equal(r.over, true);
  assert.equal(g.over, true);
  assert.deepEqual(r.skipped.sort(), [0, 1]);
  const c = g.counts();
  assert.equal(c[0] + c[1], 12 * 9);
  assert.deepEqual(g.winners(), [c[0] > c[1] ? 0 : 1]);
  // exactly equal counts: a draw
  const d = newGame('hh', { W: 12, H: 8 });
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) d.own.set(d.cellKey(x, y), x < 6 ? 0 : 1);
  d.nextQuestion();
  assert.deepEqual(d.winners(), [0, 1]);
  assert.equal(outcomeText(d), 'It’s a draw!');
});

test('outcome texts by mode', () => {
  const g = newGame('hc', { W: 12, H: 9 });
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) g.own.set(g.cellKey(x, y), x < 8 ? 0 : 1);
  g.nextQuestion();
  assert.equal(outcomeText(g), 'You win!');
  const h = newGame('hhc', { W: 12, H: 9 });
  for (let y = 0; y < h.H; y++) for (let x = 0; x < h.W; x++) h.own.set(h.cellKey(x, y), x < 3 ? 0 : x < 6 ? 1 : 2);
  h.nextQuestion();
  assert.equal(outcomeText(h), 'Winner: Computer!');
});

// ---------- the question draw ----------
test('humans are asked weighted products, computers uniformly', () => {
  const tally = (mode, turn) => {
    const g = new Game({ rng: mulberry32(9), weight: (a, b) => (a === 2 && b === 3 ? 500 : 1) });
    g.newGame({ mode, maxn: 10, W: 20, H: 14 });
    g.turn = turn;
    let hits = 0;
    for (let i = 0; i < 300; i++) {
      g.nextQuestion();
      if (g.pair[0] === 2 && g.pair[1] === 3) hits++;
    }
    return hits / 300;
  };
  assert.ok(tally('hh', 0) > 0.6, 'a human is asked the failed product much more often');
  assert.ok(tally('hc', 1) < 0.1, 'the computer ignores the weights');
});

// ---------- whole games ----------
test('a scripted game of every mode finishes, with consistent squares and no overlaps', () => {
  for (const mode of ['hh', 'hc', 'hhc', 'hcc']) {
    const rng = mulberry32(11);
    const g = newGame(mode, { W: 18, H: 12, seed: 5 });
    for (let i = 0; i < 400 && !g.over; i++) {
      const r = correctMove(g, rng); // the scripted player also plays the computers' seats here
      assert.equal(r.status, 'played');
      assert.equal(r.correct, true);
    }
    assert.equal(g.over, true, mode);
    const total = g.rects.reduce((s, r) => s + r.w * r.h, 0);
    assert.equal(g.counts().reduce((a, b) => a + b, 0), total, `${mode}: squares equal the claimed rectangles`);
    assert.equal(g.own.size, total, `${mode}: no overlapping claims`);
  }
});

test('the question clock reports seconds to onAnswer and stops while paused', () => {
  let t = 0;
  const got = [];
  const g = new Game({ rng: mulberry32(1), now: () => t, onAnswer: (p, ok, s) => got.push(s) });
  g.newGame({ mode: 'hc', maxn: 10, level: 'easy', W: 16, H: 12 });
  t = 5000;
  assert.equal(g.seconds(), 5);
  g.pauseClock(); t = 65000; g.resumeClock();
  assert.equal(g.seconds(), 5);
  t = 8000 + 60000;
  assert.equal(g.seconds(), 8);
});
