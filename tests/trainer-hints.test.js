import test from 'node:test';
import assert from 'node:assert/strict';
import { hintFor, HINT_AFTER_SECONDS } from '../src/trainer/hints.js';
import { translations } from '../src/trainer/strings.js';
import { fmt } from '../src/i18n.js';
import { Session } from '../src/trainer/session.js';

test('nines: ten times, then take one away, in either order', () => {
  assert.deepEqual(hintFor(6, 9), { key: 'nine', p: { lo: 6, ten: 60 } });
  assert.deepEqual(hintFor(9, 6), hintFor(6, 9));
});

test('fives: halve an even factor, take half of ten times an odd one', () => {
  assert.deepEqual(hintFor(5, 8), { key: 'fiveEven', p: { hi: 8, half: 4 } });
  assert.deepEqual(hintFor(7, 5), { key: 'fiveOdd', p: { hi: 7, ten: 70 } });
});

test('7 × 8 gets the number run, other hard products are split around 5', () => {
  assert.equal(hintFor(8, 7).key, 'run');
  assert.deepEqual(hintFor(6, 8), { key: 'split', p: { lo: 6, part: 30, r: 3 } });
  assert.deepEqual(hintFor(7, 7), { key: 'split', p: { lo: 7, part: 35, r: 2 } });
});

test('easy products get no hint', () => {
  for (const [a, b] of [[2, 3], [3, 4], [4, 4], [2, 10], [10, 10], [5, 10], [7, 10]]) assert.equal(hintFor(a, b), null);
});

test('spoken Russian rhythms only appear in Russian', () => {
  assert.deepEqual(hintFor(6, 6, 'ru'), { text: 'шестью шесть — тридцать шесть' });
  assert.deepEqual(hintFor(5, 5, 'ru'), { text: 'пятью пять — двадцать пять' });
  assert.deepEqual(hintFor(8, 6, 'ru'), { text: 'шестью восемь — сорок восемь' });
  assert.equal(hintFor(6, 6, 'en').key, 'split');
  assert.equal(hintFor(5, 5, 'de').key, 'fiveOdd');
});

test('every hint key has a sentence in every language, with all its numbers filled in', () => {
  for (const [a, b] of [[7, 8], [6, 9], [5, 8], [5, 7], [6, 8]]) {
    const h = hintFor(a, b);
    for (const [l, t] of Object.entries(translations)) {
      assert.ok(t.hints[h.key], `${l} ${h.key}`);
      assert.doesNotMatch(fmt(t.hints[h.key], h.p), /\{/, `${l} ${h.key}`);
    }
  }
});

test('the hint appears after a few seconds', () => {
  assert.ok(HINT_AFTER_SECONDS >= 7 && HINT_AFTER_SECONDS <= 10);
});

test('a hinted right answer counts but stays out of the average time', () => {
  const s = new Session();
  s.answer(true, 2);
  s.answer(true, 30, true);
  assert.equal(s.right, 2);
  assert.equal(s.streak, 2);
  assert.equal(s.avgSeconds(), 2);
});
