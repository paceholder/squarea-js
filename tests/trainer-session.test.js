import test from 'node:test';
import assert from 'node:assert/strict';
import { Session, nextQuestion, mastered, isSlowAnswer } from '../src/trainer/session.js';
import { Stats, memoryStorage } from '../src/area/stats.js';
import { mulberry32 } from '../src/rng.js';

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
  for (const p of Stats.pairs(6)) for (let i = 0; i < 6; i++) s.record(p, true, 1.5, true); // all known and fast
  for (let i = 0; i < 3; i++) s.record([4, 6], false, null, true);                          // a mistake
  s.record([6, 6], true, 1.5, true);
  for (let i = 0; i < 6; i++) s.record([5, 6], true, 20, true);                             // right but slow
  const rng = mulberry32(3);
  const count = {};
  for (let i = 0; i < 4000; i++) {
    const k = Stats.pairKey(...nextQuestion(s, 6, null, rng));
    count[k] = (count[k] || 0) + 1;
  }
  const typical = count['3,4'] || 1;
  assert.ok(count['4,6'] > 2.5 * typical, `mistake: ${count['4,6']} vs ${typical}`);
  assert.ok(count['5,6'] > 2 * typical, `slow: ${count['5,6']} vs ${typical}`);
});

test('mastered counts the green products of the chosen tables', () => {
  const s = new Stats(memoryStorage());
  assert.deepEqual(mastered(s, 5), [0, 10]);
  for (let i = 0; i < 4; i++) s.record([3, 4], true, 2, true);
  for (let i = 0; i < 4; i++) s.record([2, 5], true, 20, true); // right but slow: not good yet
  s.record([2, 2], false, null, true);
  assert.deepEqual(mastered(s, 5), [1, 10]);
  assert.deepEqual(mastered(s, 10)[1], 45);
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

/** How often each product is asked in 4000 draws from the tables up to 5. */
function tally(stats) {
  const rng = mulberry32(5);
  const count = {};
  for (let i = 0; i < 4000; i++) {
    const k = Stats.pairKey(...nextQuestion(stats, 5, null, rng));
    count[k] = (count[k] || 0) + 1;
  }
  return count;
}

test('when everything is green, products with fewer answers are asked more often, but not overwhelmingly', () => {
  const s = new Stats(memoryStorage());
  for (const p of Stats.pairs(5)) for (let i = 0; i < (p.join() === '3,4' ? 3 : 10); i++) s.record(p, true, 2, true);
  assert.deepEqual(mastered(s, 5), [10, 10]);
  const count = tally(s);
  const ratio = count['3,4'] / count['2,3'];
  assert.ok(ratio > 2.5 && ratio < 5, `${count['3,4']} vs ${count['2,3']}`);
});

test('when everything is green and equally practised, slower products are asked more often', () => {
  const s = new Stats(memoryStorage());
  for (const p of Stats.pairs(5)) for (let i = 0; i < 6; i++) s.record(p, true, p.join() === '3,4' ? 8 : 2, true);
  assert.deepEqual(mastered(s, 5), [10, 10]);
  const count = tally(s);
  assert.ok(count['3,4'] > 1.6 * count['2,3'], `${count['3,4']} vs ${count['2,3']}`);
});
