import test from 'node:test';
import assert from 'node:assert/strict';
import { heatStatus, heatColor, HEAT_COLORS } from '../src/area/heat.js';

test('a product never asked is "new"', () => {
  assert.equal(heatStatus(0, 0), 'new');
});

test('mostly wrong answers make a weak spot', () => {
  assert.equal(heatStatus(0, 1), 'weak');
  assert.equal(heatStatus(1, 1), 'weak');
  assert.equal(heatStatus(3, 2), 'weak'); // 40% wrong
});

test('several answers with hardly any mistakes are good', () => {
  assert.equal(heatStatus(3, 0), 'good');
  assert.equal(heatStatus(10, 0), 'good');
  assert.equal(heatStatus(8, 2), 'good'); // 20% wrong
});

test('few answers, or some mistakes, are shaky: not yet proven either way', () => {
  assert.equal(heatStatus(1, 0), 'shaky');
  assert.equal(heatStatus(2, 0), 'shaky');
  assert.equal(heatStatus(5, 2), 'shaky'); // 29% wrong
});

test('the four states have four different colours', () => {
  const colors = new Set(Object.values(HEAT_COLORS));
  assert.equal(colors.size, 4);
  assert.equal(heatColor(0, 0), HEAT_COLORS.new);
  assert.equal(heatColor(0, 3), HEAT_COLORS.weak);
  assert.equal(heatColor(9, 0), HEAT_COLORS.good);
});

test('more mistakes never make a product look better', () => {
  const rank = { weak: 0, shaky: 1, good: 2 };
  for (let ok = 1; ok <= 12; ok++) {
    let last = Infinity;
    for (let fail = 0; fail <= 12; fail++) {
      const r = rank[heatStatus(ok, fail)];
      assert.ok(r <= last, `ok=${ok}: fail=${fail} looks better than fail=${fail - 1}`);
      last = r;
    }
  }
});

test('a product answered right but slowly stays shaky', () => {
  assert.equal(heatStatus(10, 0, true), 'shaky');
  assert.equal(heatStatus(1, 3, true), 'weak');
});
