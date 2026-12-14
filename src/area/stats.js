// Per-product answer statistics, so products the child gets wrong or has rarely seen are asked more often.
// The storage is injected (anything with getItem/setItem/removeItem, e.g. localStorage), so this
// module also runs in Node tests. No DOM access.
import { randomRng } from '../rng.js';

export const STATS_KEY = 'squarea.area.stats';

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

  record(pair, ok) {
    const k = Stats.pairKey(pair[0], pair[1]);
    const r = (this.d[k] ||= { ok: 0, fail: 0 });
    r[ok ? 'ok' : 'fail'] += 1;
    this.save();
  }

  /**
   * How likely a product is to be asked, relative to the others (never below 1):
   * - mistakes raise it, and right answers fade that again;
   * - a product asked rarely gets a boost that vanishes as it is practised, so a new product
   *   (weight 4) comes up more often than one answered correctly many times (close to 1).
   */
  weight(a, b) {
    const [ok, fail] = this.get(a, b);
    const mistakes = (4 * fail) / (1 + 0.5 * ok);
    const rarity = 3 / (1 + ok + fail);
    return 1 + mistakes + rarity;
  }

  /** The products with mistakes that will come up most often, worst first: up to n pairs [a, b]. */
  weakest(n = 3) {
    return Stats.pairs(10)
      .filter(([a, b]) => this.get(a, b)[1] > 0)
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
