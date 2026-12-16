import test from 'node:test';
import assert from 'node:assert/strict';
import { Stats, memoryStorage, weightedChoice, sharedStats, STATS_KEY, OLD_STATS_KEY } from '../src/area/stats.js';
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

test('7x8 and 8x7 have separate records; an Area Duel answer counts for both, once in the totals', () => {
  const s = new Stats(memoryStorage());
  s.record([8, 7], false);
  s.record([7, 8], true);
  assert.deepEqual(s.get(7, 8), [1, 0]);
  assert.deepEqual(s.get(8, 7), [0, 1]);
  s.recordEither([3, 4], true);
  s.recordEither([5, 5], false);
  assert.deepEqual([s.get(3, 4), s.get(4, 3), s.get(5, 5)], [[1, 0], [1, 0], [0, 1]]);
  assert.deepEqual(s.totals(), [2, 2]);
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
  assert.equal(new Stats(st).avgSeconds(3, 4), 60);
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

const DAY = 86400000;
/** Stats with a clock that the test moves, in days. */
function clocked(storage = memoryStorage()) {
  let day = 100;
  const s = new Stats(storage, STATS_KEY, () => day * DAY + DAY / 2);
  return { s, later: (n) => { day += n; } };
}

test('strength grows with quick answers on different days; mistakes push back through yellow to red', () => {
  const { s, later } = clocked();
  const answer = (ok) => { s.record([6, 7], ok, 2, true); return s.look(6, 7).status; };
  for (let i = 0; i < 20; i++) assert.equal(answer(true), 'fair');
  later(1); assert.equal(answer(true), 'good');  // 3 days
  later(2); answer(true);                        // 7 days
  later(4); assert.equal(answer(true), 'great'); // 14 days
  assert.equal(s.look(7, 6).status, 'new');
  for (const colour of ['good', 'fair', 'shaky', 'weak', 'weak']) assert.equal(answer(false), colour);
  for (const colour of ['shaky', 'fair']) assert.equal(answer(true), colour);
});

test('slow or untimed answers add no strength, and dark green needs a quick one', () => {
  const { s, later } = clocked();
  s.record([3, 4], true, 2, true);
  later(5); s.record([3, 4], true, 12, true);
  later(5); s.record([3, 4], true, null, true);
  assert.equal(s.look(3, 4).status, 'fair');
  for (let i = 0; i < 6; i++) { later(10); s.record([3, 4], true, 7, true); }
  assert.equal(s.look(3, 4).status, 'good');
  later(10); s.record([3, 4], true, 3, true);
  assert.equal(s.look(3, 4).status, 'great');
});

test('an overdue product is stale and weighs more; a right answer refreshes it', () => {
  const { s, later } = clocked();
  s.record([3, 4], true, 2, true);
  later(1); s.record([3, 4], true, 2, true); // 3 days
  const fresh = s.weight(3, 4);
  later(9);
  assert.deepEqual([s.look(3, 4).status, s.look(3, 4).slid, s.look(3, 4).days], ['fair', 1, 9]);
  assert.equal(s.weight(3, 4), fresh + 2);
  s.record([3, 4], true, null, true);
  assert.equal(s.look(3, 4).slid, 0);
  assert.equal(s.look(3, 4).status, 'good');
});

test('the history keeps the last 10 answers, and recent times replace the lifetime average', () => {
  const { s } = clocked();
  for (let i = 0; i < 12; i++) s.record([6, 7], true, 20, true);
  for (let i = 0; i < 10; i++) s.record([6, 7], true, 2, true);
  assert.equal(s.d['6x7'].h.length, 10);
  assert.equal(s.avgDrillSeconds(6, 7), 2);
});

test('old records are converted once, to both orders, looking as before', () => {
  const store = memoryStorage();
  store.setItem(OLD_STATS_KEY, JSON.stringify({
    '6,7': { ok: 9, fail: 0, dt: 18, dn: 9 }, '3,4': { ok: 4, fail: 0 }, '2,3': { ok: 1, fail: 0 }, '8,9': { ok: 0, fail: 2 }, '5,5': { ok: 3, fail: 0 },
  }));
  const { s } = clocked(store);
  assert.deepEqual([[6, 7], [7, 6], [4, 3], [3, 2], [9, 8]].map((p) => s.look(...p).status), ['great', 'great', 'good', 'fair', 'weak']);
  assert.deepEqual(s.totals(), [17, 2]);
  assert.deepEqual(clocked(store).s.totals(), [17, 2]);
  s.reset();
  assert.deepEqual(clocked(store).s.totals(), [0, 0]);
});
