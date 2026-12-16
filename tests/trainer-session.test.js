import test from 'node:test';
import assert from 'node:assert/strict';
import { Session, nextQuestion, mastered, isSlowAnswer } from '../src/trainer/session.js';
import { Stats, memoryStorage } from '../src/area/stats.js';
import { mulberry32 } from '../src/rng.js';

test('without any history every product and order comes up', () => {
  const s = new Stats(memoryStorage());
  const rng = mulberry32(8);
  const seen = new Set();
  for (let i = 0; i < 1500; i++) seen.add(nextQuestion(s, 5, null, rng).join('x'));
  assert.equal(seen.size, 16);
});

test('questions stay within the chosen table and use both factor orders', () => {
  const s = new Stats(memoryStorage());
  const rng = mulberry32(1);
  let swapped = false, straight = false;
  for (let i = 0; i < 300; i++) {
    const [a, b] = nextQuestion(s, 5, null, rng);
    assert.ok(a >= 2 && a <= 5 && b >= 2 && b <= 5);
    if (a > b) swapped = true;
    if (a < b) straight = true;
  }
  assert.ok(swapped && straight);
});

test('the same product is never asked twice in a row, even with the factors swapped', () => {
  const s = new Stats(memoryStorage());
  s.record([7, 8], false); // a heavy favourite
  const rng = mulberry32(2);
  let prev = [7, 8];
  for (let i = 0; i < 500; i++) {
    const q = nextQuestion(s, 10, prev, rng);
    assert.notEqual(Stats.pairKey(...q), Stats.pairKey(...prev));
    prev = q;
  }
});

test('wrong and slow products are asked far more often than fast, well-known ones', () => {
  const s = new Stats(memoryStorage());
  for (const p of Stats.ordered(6)) for (let i = 0; i < 6; i++) s.record(p, true, 1.5, true); // all known and fast
  for (let i = 0; i < 3; i++) s.record([4, 6], false, null, true);                          // a mistake
  s.record([6, 6], true, 1.5, true);
  for (let i = 0; i < 6; i++) s.record([5, 6], true, 20, true);                             // right but slow
  const rng = mulberry32(3);
  const count = {};
  for (let i = 0; i < 4000; i++) {
    const k = Stats.key(...nextQuestion(s, 6, null, rng));
    count[k] = (count[k] || 0) + 1;
  }
  const typical = count['3x4'] || 1;
  assert.ok(count['4x6'] > 2.5 * typical, `mistake: ${count['4x6']} vs ${typical}`);
  assert.ok(count['5x6'] > 2 * typical, `slow: ${count['5x6']} vs ${typical}`);
});

/** Stats whose clock the test moves, in days; `learn` makes a product green on two days. */
function green(products, times = () => 1, secs = () => 2) {
  let day = 100;
  const s = new Stats(memoryStorage(), 'k', () => day * 86400000 + 43200000);
  for (const p of products) s.record(p, true, secs(p), true);
  day += 1;
  for (const p of products) for (let i = 0; i < times(p); i++) s.record(p, true, secs(p), true);
  return s;
}

test('mastered counts the green products of the chosen tables, both orders', () => {
  assert.deepEqual(mastered(new Stats(memoryStorage()), 10), [0, 81]);
  const s = green([[3, 4], [2, 5]]);
  s.record([2, 2], false, null, true);
  assert.deepEqual(mastered(s, 5), [2, 16]);
});

test('a missed product is asked swapped after three other questions', () => {
  const s = new Stats(memoryStorage());
  const ss = new Session();
  const rng = mulberry32(7);
  ss.missed([7, 8]);
  let prev = [7, 8];
  const asked = [];
  for (let i = 0; i < 4; i++) asked.push((prev = ss.next(s, 10, prev, rng)));
  assert.deepEqual(asked[3], [8, 7]);
  assert.equal(ss.swaps.length, 0);
  ss.missed([5, 5]);
  assert.equal(ss.swaps.length, 0, 'nothing to swap in a square');
});

test('the session tallies answers, the streak and the average time of right answers', () => {
  const ss = new Session();
  assert.equal(ss.avgSeconds(), null);
  ss.answer(true, 2); ss.answer(true, 4);
  assert.deepEqual([ss.right, ss.streak, ss.avgSeconds()], [2, 2, 3]);
  ss.answer(false, 9);
  assert.deepEqual([ss.wrong, ss.streak, ss.avgSeconds()], [1, 0, 3]);
});

test('an answer is slow from the trainer threshold on', () => {
  assert.ok(!isSlowAnswer(8) && isSlowAnswer(15));
});

/** How often each product is asked in 8000 draws from the tables up to 5. */
function tally(stats) {
  const rng = mulberry32(5);
  const count = {};
  for (let i = 0; i < 8000; i++) {
    const k = Stats.key(...nextQuestion(stats, 5, null, rng));
    count[k] = (count[k] || 0) + 1;
  }
  return count;
}

test('when everything is green, products with fewer answers are asked more often, but not overwhelmingly', () => {
  const s = green(Stats.ordered(5), (p) => (p.join() === '3,4' ? 2 : 9));
  assert.deepEqual(mastered(s, 5), [16, 16]);
  const count = tally(s);
  const ratio = count['3x4'] / count['2x3'];
  assert.ok(ratio > 2.5 && ratio < 5, `${count['3x4']} vs ${count['2x3']}`);
});

test('when everything is green and equally practised, slower products are asked more often', () => {
  const s = green(Stats.ordered(5), () => 5, (p) => (p.join() === '3,4' ? 8 : 2));
  assert.deepEqual(mastered(s, 5), [16, 16]);
  const count = tally(s);
  assert.ok(count['3x4'] > 1.6 * count['2x3'], `${count['3x4']} vs ${count['2x3']}`);
});
