import test from 'node:test';
import assert from 'node:assert/strict';
import { heatLook, heatColor, levelOf, pushedBack, HEAT_COLORS, INTERVALS } from '../src/area/heat.js';

const at = (step, days) => heatLook({ asked: true, step, days });
const step = (interval) => INTERVALS.indexOf(interval);

test('never asked is "new" and grey', () => {
  assert.equal(heatLook({ asked: false }).status, 'new');
  assert.equal(heatColor(heatLook({ asked: false })), HEAT_COLORS.new);
});

test('the colour follows the strength', () => {
  assert.deepEqual([-2, -1, ...INTERVALS.keys()].map((s) => at(s, 0).status), ['weak', 'shaky', 'fair', 'good', 'good', 'great', 'great', 'great', 'great']);
});

test('a wrong answer pushes back exactly one colour', () => {
  for (const [from, to] of [[3, 2], [2, 1], [1, -1], [-1, -2], [-2, -2]]) assert.equal(levelOf(pushedBack(from)), to, `from ${from}`);
});

test('time slides a green back gradually, one colour at most and never into yellow or red', () => {
  const s = step(14);
  assert.deepEqual(at(s, 14), { status: 'great', position: 3, slid: 0 });
  assert.equal(at(s, 28).position, 2.5);
  assert.deepEqual(at(s, 42), { status: 'good', position: 2, slid: 1 });
  assert.equal(at(s, 1000).position, 2);
  assert.equal(at(0, 1000).status, 'fair');
  assert.equal(at(1, 1000).status, 'fair');
  assert.equal(at(-1, 1000).status, 'shaky');
  assert.equal(at(-2, 1000).status, 'weak');
});

test('colours blend between neighbours on the line', () => {
  assert.equal(new Set(Object.values(HEAT_COLORS)).size, 6);
  assert.equal(heatColor(at(step(14), 0)), HEAT_COLORS.great);
  assert.equal(heatColor(at(step(14), 42)), HEAT_COLORS.good);
  assert.equal(heatColor(at(step(14), 28)), '#66cc91');
});
