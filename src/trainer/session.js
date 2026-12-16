// Multiplication trainer: question choice and the running tally of one visit. Pure, no DOM.
// The long-term record (right/wrong counts and timings per product) lives in the shared Stats.
import { randomRng } from '../rng.js';
import { Stats, weightedChoice, DRILL_SLOW_SECONDS } from '../area/stats.js';

export const TABLES = [5, 7, 10];
const SWAP_AFTER = 3; // other questions asked before a missed product comes back with its factors swapped

// Levelling up starts when this share of the products is green and reaches full strength when all are.
const LEVEL_FROM = 0.8;

/** Green on the heat map, light or dark, pale or not. */
const isGood = (stats, a, b) => ['good', 'great'].includes(stats.look(a, b).status);

/**
 * Draw a product by the shared weights (mistakes, slowness, rarity). When most products are green,
 * the green ones answered less often than the others are also preferred, so that they catch up.
 * This fades in gradually, and leaves the weights of products that are not green alone.
 */
function draw(stats, maxn, rng) {
  const pairs = Stats.ordered(maxn);
  const green = pairs.map(([a, b]) => isGood(stats, a, b));
  const counts = pairs.map(([a, b]) => { const [ok, fail] = stats.get(a, b); return ok + fail; });
  const greens = green.filter(Boolean).length;
  const strength = Math.max(0, (greens / pairs.length - LEVEL_FROM) / (1 - LEVEL_FROM));
  const usual = counts.reduce((sum, n, i) => sum + (green[i] ? n : 0), 0) / (greens || 1);
  const weights = pairs.map(([a, b], i) =>
    stats.weight(a, b) * (green[i] ? ((1 + usual) / (1 + counts[i])) ** strength : 1));
  return weightedChoice(rng, pairs, weights);
}

/**
 * The next question [a, b] (asked as a × b): see draw() for the choice. The same product is never
 * asked twice in a row, not even swapped.
 */
export function nextQuestion(stats, maxn, prev = null, rng = randomRng) {
  let pair = draw(stats, maxn, rng);
  for (let i = 0; i < 8 && prev && Stats.pairKey(...pair) === Stats.pairKey(...prev); i++) pair = draw(stats, maxn, rng);
  return pair;
}

/** [products that are green on the heat map, all products, both orders] for the tables up to maxn. */
export function mastered(stats, maxn) {
  const pairs = Stats.ordered(maxn);
  const good = pairs.filter(([a, b]) => isGood(stats, a, b)).length;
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
    this.swaps = []; // missed products waiting to be asked the other way round: { q, wait }
  }

  /** Note a miss of a × b, so that b × a is asked a few questions later. */
  missed([a, b]) {
    if (a !== b) this.swaps.push({ q: [b, a], wait: SWAP_AFTER });
  }

  /** The next question: a swapped product that is due, else one drawn by nextQuestion(). */
  next(stats, maxn, prev = null, rng = randomRng) {
    const i = this.swaps.findIndex(({ q, wait }) => wait <= 0 && Math.max(...q) <= maxn
      && !(prev && Stats.pairKey(...q) === Stats.pairKey(...prev)));
    for (const s of this.swaps) s.wait -= 1;
    return i < 0 ? nextQuestion(stats, maxn, prev, rng) : this.swaps.splice(i, 1)[0].q;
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
