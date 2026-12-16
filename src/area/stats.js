// Per-product answer statistics, so products the child gets wrong or has rarely seen are asked more often.
// The storage is injected (anything with getItem/setItem/removeItem, e.g. localStorage), so this
// module also runs in Node tests. No DOM access.
import { randomRng } from '../rng.js';

export const STATS_KEY = 'squarea.area.stats';
// A turn includes walking the rectangle, so these are generous: up to 8 s is fast, 30 s or more is slow.
export const FAST_SECONDS = 8;
export const SLOW_SECONDS = 30;
// The trainer times a typed answer only (no walking), so it has its own, much shorter scale.
export const DRILL_FAST_SECONDS = 3;
export const DRILL_SLOW_SECONDS = 15;
// Typing takes longer for a longer answer, so trainer times are compared as if every answer had two digits.
export const DIGIT_SECONDS = 0.5;
// "Fast" (needed for the best heat-map colour) takes this many timed answers with hardly any slowness:
// about 4 s on average in the trainer, about 10 s for an Area Duel turn.
const FAST_MIN_TIMED = 5;
const FAST_MAX_SLOWNESS = 1 / 12;
const MAX_SECONDS = 60;
const SLOW_BOOST = 1.5; // the most a slow product adds to its weight: a nudge, not a rule
const DRILL_SLOW_BOOST = 4; // in the trainer, speed is the point, so slowness counts for more

/** Pick one item with probability proportional to its weight. */
export function weightedChoice(rng, items, weights) {
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

/** A tiny in-memory stand-in for localStorage (also the fallback when storage is blocked). */
export function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
  };
}

function defaultStorage() {
  try {
    const s = globalThis.localStorage;
    s.getItem(STATS_KEY); // throws when storage is blocked
    return s;
  } catch {
    return memoryStorage();
  }
}

export class Stats {
  constructor(storage = defaultStorage(), key = STATS_KEY) {
    this.storage = storage;
    this.key = key;
    this.d = {};
    try {
      const parsed = JSON.parse(storage.getItem(key) ?? '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) this.d = parsed;
    } catch { /* corrupt or missing data: start empty */ }
  }

  /** Products are unordered: 7x8 and 8x7 share a record, keyed "7,8". */
  static pairKey(a, b) {
    return `${Math.min(a, b)},${Math.max(a, b)}`;
  }

  /** All products a <= b with both factors in 2..maxn. */
  static pairs(maxn) {
    const out = [];
    for (let a = 2; a <= maxn; a++) for (let b = a; b <= maxn; b++) out.push([a, b]);
    return out;
  }

  /** [right answers, wrong answers] for a product. */
  get(a, b) {
    const r = this.d[Stats.pairKey(a, b)] || {};
    return [r.ok || 0, r.fail || 0];
  }

  /**
   * `seconds` (optional) is how long a right answer took; it feeds the speed measure below.
   * `drill` says the answer came from the trainer: its times are kept apart from Area Duel turns
   * (fields dt/dn instead of t/n) because the two are not comparable. Right/wrong counts are shared.
   */
  record(pair, ok, seconds = null, drill = false) {
    const k = Stats.pairKey(pair[0], pair[1]);
    const r = (this.d[k] ||= { ok: 0, fail: 0 });
    r[ok ? 'ok' : 'fail'] += 1;
    if (ok && Number.isFinite(seconds) && seconds >= 0) {
      const [sum, count] = drill ? ['dt', 'dn'] : ['t', 'n'];
      r[sum] = (r[sum] || 0) + Math.min(seconds, MAX_SECONDS); // a forgotten turn must not wreck the average
      r[count] = (r[count] || 0) + 1;
    }
    this.save();
  }

  /** Average seconds a right answer took, or null when none was timed. */
  avgSeconds(a, b) {
    const r = this.d[Stats.pairKey(a, b)];
    return r && r.n ? r.t / r.n : null;
  }

  /** Average seconds a right answer took in the trainer, or null when none was timed. */
  avgDrillSeconds(a, b) {
    const r = this.d[Stats.pairKey(a, b)];
    return r && r.dn ? r.dt / r.dn : null;
  }

  /** 0 (fast) .. 1 (slow): how far the average time lies between FAST_SECONDS and SLOW_SECONDS. */
  turnSlowness(a, b) {
    const avg = this.avgSeconds(a, b);
    if (avg === null) return 0;
    return Math.min(1, Math.max(0, (avg - FAST_SECONDS) / (SLOW_SECONDS - FAST_SECONDS)));
  }

  /** The same for the trainer, on the shorter DRILL_* scale and allowing for the digits to type. */
  drillSlowness(a, b) {
    const avg = this.avgDrillSeconds(a, b);
    if (avg === null) return 0;
    const fair = avg - DIGIT_SECONDS * (String(a * b).length - 2);
    return Math.min(1, Math.max(0, (fair - DRILL_FAST_SECONDS) / (DRILL_SLOW_SECONDS - DRILL_FAST_SECONDS)));
  }

  /** The worse of the two: a product that is slow in either game is slow. */
  slowness(a, b) {
    return Math.max(this.turnSlowness(a, b), this.drillSlowness(a, b));
  }

  /** Right but slow: such a product is not yet "good". */
  isSlow(a, b) {
    return this.slowness(a, b) >= 0.5;
  }

  /** Proven fast: enough timed answers, and quick in every game they came from. */
  isFast(a, b) {
    const r = this.d[Stats.pairKey(a, b)] || {};
    return (r.n || 0) + (r.dn || 0) >= FAST_MIN_TIMED && this.slowness(a, b) <= FAST_MAX_SLOWNESS;
  }

  /**
   * How likely a product is to be asked, relative to the others (never below 1):
   * - mistakes raise it, and right answers fade that again;
   * - answers that take long add a little (at most SLOW_BOOST);
   * - a product asked rarely gets a boost that vanishes as it is practised, so a new product
   *   (weight 4) comes up more often than one answered correctly many times (close to 1).
   */
  weight(a, b) {
    const [ok, fail] = this.get(a, b);
    const mistakes = (4 * fail) / (1 + 0.5 * ok);
    const rarity = 3 / (1 + ok + fail);
    return 1 + mistakes + rarity + SLOW_BOOST * this.turnSlowness(a, b) + DRILL_SLOW_BOOST * this.drillSlowness(a, b);
  }

  /** The products with mistakes or slow answers that will come up most often, worst first: up to n pairs [a, b]. */
  weakest(n = 3) {
    return Stats.pairs(10)
      .filter(([a, b]) => this.get(a, b)[1] > 0 || this.isSlow(a, b))
      .sort((p, q) => this.weight(...q) - this.weight(...p))
      .slice(0, n);
  }

  /** Total [right, wrong] answers recorded over all products. */
  totals() {
    let ok = 0, fail = 0;
    for (const r of Object.values(this.d)) {
      ok += r.ok || 0;
      fail += r.fail || 0;
    }
    return [ok, fail];
  }

  /** Draw a product, biased towards the ones answered wrongly or asked rarely. */
  pick(maxn, rng = randomRng) {
    const pairs = Stats.pairs(maxn);
    return weightedChoice(rng, pairs, pairs.map(([a, b]) => this.weight(a, b)));
  }

  /** Forget everything, here and in storage. */
  reset() {
    this.d = {};
    this.save();
  }

  save() {
    try {
      this.storage.setItem(this.key, JSON.stringify(this.d));
    } catch { /* storage full or blocked: keep going in memory */ }
  }
}

let shared = null;
/**
 * The one Stats object of the page. Area Duel and the trainer both write to the same record, and each
 * save writes the whole thing, so they must not hold separate copies that would overwrite each other.
 */
export function sharedStats() {
  return (shared ||= new Stats());
}
