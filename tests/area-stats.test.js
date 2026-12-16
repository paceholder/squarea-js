import test from 'node:test';
import assert from 'node:assert/strict';
import { Stats, memoryStorage, weightedChoice, sharedStats, STATS_KEY } from '../src/area/stats.js';
import { mulberry32 } from '../src/rng.js';

test('a new product has weight 4; mistakes raise it, right answers lower it', () => {
  const s = new Stats(memoryStorage());
  assert.equal(s.weight(3, 4), 1 + 3); // 1 + rarity boost
  s.record([3, 4], false);
  s.record([3, 4], false);
  assert.equal(s.weight(3, 4), 1 + 4 * 2 / 1 + 3 / 3); // 2 mistakes, asked twice
  s.record([3, 4], true);
  s.record([3, 4], true);
  assert.equal(s.weight(3, 4), 1 + 4 * 2 / (1 + 0.5 * 2) + 3 / 5);
});

test('rarely asked products weigh more than well-practised ones, and never less than 1', () => {
  const s = new Stats(memoryStorage());
  const w = [];
  for (let n = 0; n <= 40; n++) {
    w.push(s.weight(6, 7));
    s.record([6, 7], true);
  }
  for (let i = 1; i < w.length; i++) assert.ok(w[i] < w[i - 1], `weight must fall with every right answer (step ${i})`);
  assert.equal(w[0], 4);
  assert.ok(w[40] > 1 && w[40] < 1.1, `after 40 right answers the weight is close to 1, got ${w[40]}`);
});

test('a mistake outweighs rarity: a failed product beats a never-asked one', () => {
  const s = new Stats(memoryStorage());
  s.record([5, 9], false);
  assert.ok(s.weight(5, 9) > s.weight(2, 3));
});

test('totals() adds up right and wrong answers over all products', () => {
  const s = new Stats(memoryStorage());
  assert.deepEqual(s.totals(), [0, 0]);
  s.record([2, 3], true);
  s.record([2, 3], false);
  s.record([9, 9], true);
  assert.deepEqual(s.totals(), [2, 1]);
});

test('products are unordered: 7x8 and 8x7 share a record', () => {
  const s = new Stats(memoryStorage());
  s.record([8, 7], false);
  s.record([7, 8], true);
  assert.deepEqual(s.get(7, 8), [1, 1]);
  assert.deepEqual(s.get(8, 7), [1, 1]);
  assert.deepEqual(Object.keys(s.d), ['7,8']);
});

test('records persist through the injected storage and survive a reload', () => {
  const store = memoryStorage();
  const a = new Stats(store);
  a.record([6, 9], false);
  a.record([2, 2], true);
  assert.ok(store.getItem(STATS_KEY), 'written to storage');
  const b = new Stats(store);
  assert.deepEqual(b.get(6, 9), [0, 1]);
  assert.deepEqual(b.get(2, 2), [1, 0]);
});

test('reset clears memory and storage', () => {
  const store = memoryStorage();
  const s = new Stats(store);
  s.record([5, 5], false);
  s.reset();
  assert.deepEqual(s.get(5, 5), [0, 0]);
  assert.deepEqual(new Stats(store).get(5, 5), [0, 0]);
});

test('corrupt or foreign stored data is ignored', () => {
  for (const junk of ['not json', '[1,2]', 'null', '42']) {
    const store = memoryStorage();
    store.setItem(STATS_KEY, junk);
    const s = new Stats(store);
    assert.deepEqual(s.get(2, 3), [0, 0], junk);
    s.record([2, 3], true); // and it keeps working
    assert.deepEqual(s.get(2, 3), [1, 0]);
  }
});

test('a storage that throws does not break the game', () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  const s = new Stats(broken);
  s.record([4, 4], false);
  assert.deepEqual(s.get(4, 4), [0, 1]);
});

test('pairs are a <= b within 2..maxn', () => {
  assert.equal(Stats.pairs(5).length, 10); // 2..5: 4 + 3 + 2 + 1
  assert.equal(Stats.pairs(10).length, 45);
  assert.ok(Stats.pairs(10).every(([a, b]) => a >= 2 && a <= b && b <= 10));
});

test('pick is biased towards products answered wrongly', () => {
  const s = new Stats(memoryStorage());
  for (let i = 0; i < 6; i++) s.record([7, 8], false);
  const rng = mulberry32(4);
  let hits = 0;
  const N = 2000;
  for (let i = 0; i < N; i++) {
    const [a, b] = s.pick(10, rng);
    assert.ok(a >= 2 && a <= b && b <= 10);
    if (a === 7 && b === 8) hits++;
  }
  // weight 25.4 against 44 new products of weight 4: about 13 %, versus 2 % for an unbiased draw
  assert.ok(hits / N > 0.09, `7x8 drawn ${hits}/${N}`);
});

test('pick favours products that were rarely asked over well-practised ones', () => {
  const s = new Stats(memoryStorage());
  for (const [a, b] of Stats.pairs(10)) {
    if (a === 7 && b === 8) continue; // the one product never asked
    for (let i = 0; i < 40; i++) s.record([a, b], true);
  }
  const rng = mulberry32(11);
  let hits = 0;
  const N = 3000;
  for (let i = 0; i < N; i++) {
    const [a, b] = s.pick(10, rng);
    if (a === 7 && b === 8) hits++;
  }
  // weight 4 against 44 practised products of about 1.07: about 8 %, versus 2 % for an unbiased draw
  assert.ok(hits / N > 0.05, `7x8 drawn ${hits}/${N}`);
});

test('without any history pick is roughly uniform', () => {
  const s = new Stats(memoryStorage());
  const rng = mulberry32(8);
  const seen = new Set();
  for (let i = 0; i < 1500; i++) seen.add(s.pick(5, rng).join('x'));
  assert.equal(seen.size, 10);
});

test('weightedChoice respects the weights', () => {
  const rng = mulberry32(2);
  let a = 0;
  for (let i = 0; i < 1000; i++) if (weightedChoice(rng, ['a', 'b'], [9, 1]) === 'a') a++;
  assert.ok(a > 850 && a < 950, String(a));
});

test('weakest() lists products with mistakes, worst first, and nothing when there are none', () => {
  const s = new Stats(memoryStorage());
  assert.deepEqual(s.weakest(), []);
  s.record([2, 3], true); // practised, no mistakes: not a weak spot
  assert.deepEqual(s.weakest(), []);
  for (let i = 0; i < 3; i++) s.record([7, 8], false);
  s.record([6, 9], false);
  s.record([4, 4], false);
  s.record([4, 4], true);
  s.record([4, 4], true);
  assert.deepEqual(s.weakest(2), [[7, 8], [6, 9]]);
  assert.equal(s.weakest(10).length, 3);
  assert.ok(!s.weakest(10).some(([a, b]) => a === 2 && b === 3));
});

test('slow right answers raise the weight a little and keep a product from being good', () => {
  const fast = new Stats(memoryStorage());
  const slow = new Stats(memoryStorage());
  for (let i = 0; i < 5; i++) { fast.record([6, 7], true, 4); slow.record([6, 7], true, 40); }
  assert.equal(fast.slowness(6, 7), 0);
  assert.equal(slow.slowness(6, 7), 1);
  assert.ok(slow.weight(6, 7) - fast.weight(6, 7) <= 1.5 + 1e-9);
  assert.ok(slow.weight(6, 7) > fast.weight(6, 7));
  assert.ok(slow.isSlow(6, 7) && !fast.isSlow(6, 7));
  assert.deepEqual(slow.weakest(3), [[6, 7]]);
});

test('timing is optional, capped, persisted, and ignored for wrong answers', () => {
  const st = memoryStorage();
  const s = new Stats(st);
  s.record([3, 4], true);
  assert.equal(s.avgSeconds(3, 4), null);
  s.record([3, 4], false, 99);
  assert.equal(s.avgSeconds(3, 4), null);
  s.record([3, 4], true, 1000);
  assert.equal(s.avgSeconds(3, 4), 60);
  assert.equal(new Stats(st).avgSeconds(4, 3), 60);
});

test('trainer times are kept apart from Area Duel turn times and use a shorter scale', () => {
  const s = new Stats(memoryStorage());
  for (let i = 0; i < 4; i++) s.record([6, 7], true, 18, true); // 18 s is slow for a typed answer
  assert.equal(s.avgDrillSeconds(6, 7), 18);
  assert.equal(s.avgSeconds(6, 7), null, 'the turn average is untouched');
  assert.equal(s.turnSlowness(6, 7), 0);
  assert.equal(s.drillSlowness(6, 7), 1);
  assert.ok(s.isSlow(6, 7));
  assert.deepEqual(s.get(6, 7), [4, 0], 'right answers count for both games');
  for (let i = 0; i < 4; i++) s.record([4, 5], true, 12); // the same 12 s in Area Duel is fast
  assert.ok(!s.isSlow(4, 5));
});

test('a slow trainer product weighs more than a slow Area Duel one, and wrong trainer answers count', () => {
  const a = new Stats(memoryStorage()), b = new Stats(memoryStorage());
  for (let i = 0; i < 5; i++) { a.record([6, 7], true, 40, true); b.record([6, 7], true, 40); }
  assert.ok(a.weight(6, 7) > b.weight(6, 7));
  a.record([3, 3], false, null, true);
  assert.deepEqual(a.get(3, 3), [0, 1]);
});

test('two views of one storage share data only through sharedStats()', () => {
  const s1 = sharedStats(), s2 = sharedStats();
  assert.equal(s1, s2);
});

test('trainer slowness allows for the number of digits to type', () => {
  const s = new Stats(memoryStorage());
  for (const p of [[2, 4], [6, 7], [10, 10]]) s.record(p, true, 9, true);
  assert.ok(s.drillSlowness(2, 4) > s.drillSlowness(6, 7));
  assert.ok(s.drillSlowness(10, 10) < s.drillSlowness(6, 7));
  assert.ok(s.isSlow(6, 7) && !s.isSlow(10, 10));
});

test('proven fast needs several timed answers, all quick on average', () => {
  const s = new Stats(memoryStorage());
  for (let i = 0; i < 4; i++) s.record([6, 7], true, 3, true);
  s.record([6, 7], true); // untimed (hinted) answers do not count
  assert.ok(!s.isFast(6, 7));
  s.record([6, 7], true, 3, true);
  assert.ok(s.isFast(6, 7));
  for (let i = 0; i < 5; i++) s.record([4, 5], true, 6, true);
  assert.ok(!s.isFast(4, 5) && !s.isSlow(4, 5));
});
