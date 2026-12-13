import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, N, RED, BLUE } from '../src/duel/rules.js';

const placed = (r, b) => {
  const g = new Game();
  assert.ok(g.place(r));
  assert.ok(g.place(b));
  return g;
};

test('colour rule: red may not touch top/left, blue may not touch bottom/right', () => {
  const g = new Game();
  assert.equal(g.forbidden(RED, [0, 5]), true);
  assert.equal(g.forbidden(RED, [5, 0]), true);
  assert.equal(g.forbidden(RED, [N, 5]), false);
  assert.equal(g.forbidden(RED, [5, N]), false);
  assert.equal(g.forbidden(BLUE, [N, 5]), true);
  assert.equal(g.forbidden(BLUE, [5, N]), true);
  assert.equal(g.forbidden(BLUE, [0, 5]), false);
});

test('top-right and bottom-left corners touch both colours, so nobody can use them', () => {
  const g = new Game();
  for (const c of [[N, 0], [0, N]]) {
    assert.equal(g.forbidden(RED, c), true);
    assert.equal(g.forbidden(BLUE, c), true);
  }
});

test('placing: red first, then blue, then play starts; forbidden and taken nodes are refused', () => {
  const g = new Game();
  assert.equal(g.place([0, 3]), false, 'red on its own border');
  assert.ok(g.place([5, 5]));
  assert.equal(g.turn, BLUE);
  assert.equal(g.place([5, 5]), false, 'taken');
  assert.equal(g.place([N, 3]), false, 'blue on its own border');
  assert.ok(g.place([10, 10]));
  assert.equal(g.phase, 'play');
  assert.equal(g.turn, RED);
});

test('moves stay on the grid, skip visited nodes and forbidden borders', () => {
  const g = placed([1, 1], [10, 10]);
  // red at (1,1): up (1,0) and left (0,1) are red's own borders
  const m = g.moves([1, 1], RED).map((n) => n.join(','));
  assert.deepEqual(m.sort(), ['1,2', '2,1']);
});

test('stepping leaves a trail that blocks the node', () => {
  const g = placed([5, 5], [10, 10]);
  assert.ok(g.step([6, 5]));
  assert.equal(g.turn, BLUE);
  assert.ok(g.step([10, 11]));
  assert.equal(g.step([6, 5]), false, 'not red\'s turn / not adjacent');
  assert.equal(g.edges.length, 2);
  assert.ok(g.visited.has(g.key([6, 5])));
});

test('an illegal step is ignored and does not change the turn', () => {
  const g = placed([5, 5], [10, 10]);
  assert.equal(g.step([7, 5]), false);
  assert.equal(g.step([5, 5]), false);
  assert.equal(g.turn, RED);
});

test('game ends when the player to move has no free neighbour; winner is the last mover', () => {
  const g = new Game();
  g.place([1, 1]); // red in the corner area: (1,0) and (0,1) are red's own borders
  g.place([5, 5]);
  // block red's only free neighbours with trails, then let blue make the last step
  g.visited.set(g.key([1, 2]), BLUE);
  g.visited.set(g.key([2, 1]), BLUE);
  g.turn = BLUE;
  assert.ok(g.step([5, 6]));
  assert.equal(g.turn, RED);
  assert.equal(g.phase, 'over');
  assert.equal(g.winner, BLUE);
});

test('place/step are refused in the wrong phase', () => {
  const g = new Game();
  assert.equal(g.step([1, 1]), false);
  const p = placed([5, 5], [10, 10]);
  assert.equal(p.place([7, 7]), false);
});
