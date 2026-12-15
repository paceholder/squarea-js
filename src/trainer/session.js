// Multiplication trainer: question choice and the running tally of one visit. Pure, no DOM.
// The long-term record (right/wrong counts and timings per product) lives in the shared Stats.
import { randomRng } from '../rng.js';
import { Stats, DRILL_SLOW_SECONDS } from '../area/stats.js';
import { heatStatus } from '../area/heat.js';

export const TABLES = [5, 7, 10];

/**
 * The next question [a, b] (asked as a × b): weighted towards products answered wrongly, answered
 * slowly or rarely asked, never the same product twice in a row, and with the factors in random order.
 */
export function nextQuestion(stats, maxn, prev = null, rng = randomRng) {
  let pair = stats.pick(maxn, rng);
  for (let i = 0; i < 8 && prev && Stats.pairKey(...pair) === Stats.pairKey(...prev); i++) pair = stats.pick(maxn, rng);
  return rng() < 0.5 ? [pair[0], pair[1]] : [pair[1], pair[0]];
}

/** [products that are good on the heat map, all products] for the tables up to maxn. */
export function mastered(stats, maxn) {
  const pairs = Stats.pairs(maxn);
  const good = pairs.filter(([a, b]) => heatStatus(...stats.get(a, b), stats.isSlow(a, b)) === 'good').length;
  return [good, pairs.length];
}

/** True when a right answer took long enough to be called slow in the trainer. */
export const isSlowAnswer = (seconds) => seconds >= DRILL_SLOW_SECONDS;

/** The tally of one visit to the trainer. */
export class Session {
  constructor() {
    this.right = 0;
    this.wrong = 0;
    this.streak = 0;
    this.rightSeconds = 0;
    this.timed = 0; // right answers given without a hint
  }

  /** `seconds` is how long the answer took; it only counts towards the average when right and given without a hint. */
  answer(ok, seconds, hinted = false) {
    if (ok) {
      this.right += 1;
      this.streak += 1;
      if (!hinted) {
        this.rightSeconds += seconds;
        this.timed += 1;
      }
    } else {
      this.wrong += 1;
      this.streak = 0;
    }
  }

  /** Average seconds per right answer, or null before the first one. */
  avgSeconds() {
    return this.timed ? this.rightSeconds / this.timed : null;
  }
}
