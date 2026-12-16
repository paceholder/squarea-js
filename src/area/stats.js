// Per-product answer statistics, so products the child gets wrong or has rarely seen are asked more often.
// The storage is injected (anything with getItem/setItem/removeItem, e.g. localStorage), so this
// module also runs in Node tests. No DOM access.
import { heatLook, pushedBack, INTERVALS } from './heat.js';

// Records are per ordered product ("7x8" apart from "8x7"), because swapping can confuse a child.
export const STATS_KEY = 'squarea.stats.v2';
export const OLD_STATS_KEY = 'squarea.area.stats'; // one record per unordered product ("7,8"), read once
const HISTORY = 10;           // answers kept per product
const RECENT_MIN = 3;         // this many timed answers in the history replace the lifetime average
const QUICK_SECONDS = 4.5;    // a typed answer this quick is needed to reach dark green
const QUICK_TURN_SECONDS = 10; // the same for an Area Duel turn
const AGE_BOOST = 2;          // the most an overdue product adds to its weight
const GREAT_STEP = INTERVALS.indexOf(14);
// A turn includes walking the rectangle, so these are generous: up to 8 s is fast, 30 s or more is slow.
export const FAST_SECONDS = 8;
export const SLOW_SECONDS = 30;
// The trainer times a typed answer only (no walking), so it has its own, much shorter scale.
export const DRILL_FAST_SECONDS = 3;
export const DRILL_SLOW_SECONDS = 15;
// Typing takes longer for a longer answer, so trainer times are compared as if every answer had two digits.
export const DIGIT_SECONDS = 0.5;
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

/** The calendar day of a moment (ms), counted in local time. */
export function dayNumber(ms) {
  return Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 86400000);
}

function parseObject(text) {
  try {
    const v = JSON.parse(text ?? 'null');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null; // corrupt data: start empty
  }
}

const share = (ok, fail) => fail / (ok + fail);
const extra = (a, b) => DIGIT_SECONDS * (String(a * b).length - 2); // allowance for the digits to type

export class Stats {
  constructor(storage = defaultStorage(), key = STATS_KEY, now = Date.now) {
    this.storage = storage;
    this.key = key;
    this.now = now;
    this.d = {};
    this.copied = [0, 0]; // answers held twice (in a product and its swap), left out of totals()
    let text = null, old = null;
    try {
      text = storage.getItem(key);
      if (text === null) old = parseObject(storage.getItem(OLD_STATS_KEY));
    } catch { /* storage blocked: start empty */ }
    const saved = parseObject(text);
    if (saved) {
      this.d = parseObject(JSON.stringify(saved.r ?? {})) ?? {};
      if (Array.isArray(saved.copied)) this.copied = saved.copied;
    } else if (old) {
      this.convert(old);
    }
  }

  /**
   * Take over the records of the previous format. The order asked is unknown, so both orders get the
   * same record; its strength is chosen so that the heat map looks as before, dated today.
   */
  convert(old) {
    const today = this.today();
    for (const [k, r] of Object.entries(old)) {
      const [a, b] = k.split(',').map(Number);
      const ok = r?.ok || 0, fail = r?.fail || 0;
      if (!(a && b && ok + fail)) continue;
      const slow = [[r.t, r.n, FAST_SECONDS, SLOW_SECONDS], [r.dt, r.dn, DRILL_FAST_SECONDS, DRILL_SLOW_SECONDS]]
        .some(([sum, n, fast, slowest]) => n && sum / n >= (fast + slowest) / 2);
      const wrong = share(ok, fail);
      const fastEnough = (r.dn || 0) + (r.n || 0) >= 5 && (!r.dn || r.dt / r.dn <= QUICK_SECONDS) && (!r.n || r.t / r.n <= QUICK_TURN_SECONDS);
      let s = wrong >= 0.4 ? -2 : wrong > 0.2 ? -1 : 0;
      if (ok + fail >= 8 && wrong <= 0.1 && fastEnough) s = GREAT_STEP;
      else if (ok + fail >= 3 && wrong <= 0.2 && !slow) s = INTERVALS.indexOf(7);
      const rec = { ...r, ok, fail, s, sd: today, at: today, h: [] };
      this.d[Stats.key(a, b)] = rec;
      if (a !== b) {
        this.d[Stats.key(b, a)] = { ...rec, h: [] };
        this.copied[0] += ok;
        this.copied[1] += fail;
      }
    }
    this.save();
  }

  /** The record of a × b; b × a has its own. */
  static key(a, b) {
    return `${a}x${b}`;
  }

  /** The same for both orders of a product. */
  static pairKey(a, b) {
    return `${Math.min(a, b)},${Math.max(a, b)}`;
  }

  /** All products a <= b with both factors in 2..maxn. */
  static pairs(maxn) {
    return Stats.ordered(maxn).filter(([a, b]) => a <= b);
  }

  /** All products a × b with both factors in 2..maxn, in either order. */
  static ordered(maxn) {
    const out = [];
    for (let a = 2; a <= maxn; a++) for (let b = 2; b <= maxn; b++) out.push([a, b]);
    return out;
  }

  today() {
    return dayNumber(this.now());
  }

  /** [right answers, wrong answers] for a product. */
  get(a, b) {
    const r = this.d[Stats.key(a, b)] || {};
    return [r.ok || 0, r.fail || 0];
  }

  /**
   * `seconds` (optional) is how long a right answer took; it feeds the speed measure below, and only a
   * timed answer that is not slow makes the product stronger.
   * `drill` says the answer came from the trainer: its times are kept apart from Area Duel turns
   * (fields dt/dn instead of t/n) because the two are not comparable. Right/wrong counts are shared.
   */
  record(pair, ok, seconds = null, drill = false) {
    const k = Stats.key(pair[0], pair[1]);
    const r = (this.d[k] ||= { ok: 0, fail: 0 });
    const today = this.today();
    const first = !(r.ok + r.fail);
    const shown = Math.round(this.look(pair[0], pair[1]).position); // the colour before this answer
    const secs = ok && Number.isFinite(seconds) && seconds >= 0 ? Math.min(seconds, MAX_SECONDS) : null; // a forgotten turn must not wreck the average
    r[ok ? 'ok' : 'fail'] += 1;
    if (secs !== null) {
      const [sum, count] = drill ? ['dt', 'dn'] : ['t', 'n'];
      r[sum] = (r[sum] || 0) + secs;
      r[count] = (r[count] || 0) + 1;
    }
    if (!ok) {
      r.s = first ? -1 : pushedBack(shown);
      r.sd = today;
    } else if (first || r.s < 0) {
      r.s = first ? 0 : r.s + 1; // the first right answer, or a step back up from yellow or red: at once
      r.sd = today;
    } else if (secs !== null) {
      this.strengthen(r, today, secs, drill, pair);
    }
    r.at = today;
    r.h = [...(r.h || []), [today, ok ? 1 : 0, secs, drill ? 1 : 0]].slice(-HISTORY);
    this.save();
  }

  /**
   * One step stronger for a right answer that is not slow, once half the current strength has passed
   * since the last change (so repeats on one day add nothing). Dark green and above need a quick one.
   */
  strengthen(r, today, secs, drill, [a, b]) {
    const s = r.s || 0;
    if (s >= INTERVALS.length - 1 || today - (r.sd ?? today) < Math.max(1, INTERVALS[s] / 2)) return;
    const fair = drill ? secs - extra(a, b) : secs;
    const [fast, slowest] = drill ? [DRILL_FAST_SECONDS, DRILL_SLOW_SECONDS] : [FAST_SECONDS, SLOW_SECONDS];
    if (fair >= (fast + slowest) / 2) return;
    if (s + 1 >= GREAT_STEP && fair > (drill ? QUICK_SECONDS : QUICK_TURN_SECONDS)) return;
    r.s = s + 1;
    r.sd = today;
  }

  /** An Area Duel answer: only the area is asked, so it counts for both orders. */
  recordEither([a, b], ok, seconds = null) {
    this.record([a, b], ok, seconds);
    if (a === b) return;
    this.copied[ok ? 0 : 1] += 1;
    this.record([b, a], ok, seconds);
  }

  /** How the heat map shows a product: { status, position, slid, days } (see heat.js). */
  look(a, b) {
    const r = this.d[Stats.key(a, b)];
    const asked = !!r && r.ok + r.fail > 0;
    const days = asked ? Math.max(0, this.today() - (r.at ?? this.today())) : 0;
    return { ...heatLook({ asked, step: r?.s || 0, days }), days };
  }

  /** How far time has slid a product back: 0 (fresh) .. 1 (three times its strength or more). Only green ones slide. */
  overdue(a, b) {
    return this.look(a, b).slid;
  }

  /** Average over the recent history, or over all answers while there are few of those; null if none. */
  average(a, b, drill) {
    const r = this.d[Stats.key(a, b)];
    if (!r) return null;
    const recent = (r.h || []).filter((e) => e[2] !== null && !!e[3] === drill).map((e) => e[2]);
    if (recent.length >= RECENT_MIN) return recent.reduce((x, y) => x + y, 0) / recent.length;
    const [sum, count] = drill ? [r.dt, r.dn] : [r.t, r.n];
    return count ? sum / count : null;
  }

  /** Average seconds a right answer took, or null when none was timed. */
  avgSeconds(a, b) {
    return this.average(a, b, false);
  }

  /** Average seconds a right answer took in the trainer, or null when none was timed. */
  avgDrillSeconds(a, b) {
    return this.average(a, b, true);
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
    const fair = avg - extra(a, b);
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

  /**
   * How likely a product is to be asked, relative to the others (never below 1):
   * - mistakes raise it, and right answers fade that again;
   * - answers that take long add a little (at most SLOW_BOOST);
   * - a product overdue for a repeat adds up to AGE_BOOST;
   * - a product asked rarely gets a boost that vanishes as it is practised, so a new product
   *   (weight 4) comes up more often than one answered correctly many times (close to 1).
   */
  weight(a, b) {
    const [ok, fail] = this.get(a, b);
    const mistakes = (4 * fail) / (1 + 0.5 * ok);
    const rarity = 3 / (1 + ok + fail);
    return 1 + mistakes + rarity + SLOW_BOOST * this.turnSlowness(a, b) + DRILL_SLOW_BOOST * this.drillSlowness(a, b)
      + AGE_BOOST * this.overdue(a, b);
  }

  /** The products with mistakes or slow answers that will come up most often, worst first: up to n pairs [a, b]. */
  weakest(n = 3) {
    return Stats.ordered(10)
      .filter(([a, b]) => this.get(a, b)[1] > 0 || this.isSlow(a, b))
      .sort((p, q) => this.weight(...q) - this.weight(...p))
      .slice(0, n);
  }

  /** Total [right, wrong] answers given. */
  totals() {
    let ok = 0, fail = 0;
    for (const r of Object.values(this.d)) {
      ok += r.ok || 0;
      fail += r.fail || 0;
    }
    return [ok - this.copied[0], fail - this.copied[1]];
  }

  /** Forget everything, here and in storage. */
  reset() {
    this.d = {};
    this.copied = [0, 0];
    try { this.storage.removeItem(OLD_STATS_KEY); } catch { /* blocked */ }
    this.save();
  }

  save() {
    try {
      this.storage.setItem(this.key, JSON.stringify({ v: 2, copied: this.copied, r: this.d }));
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
