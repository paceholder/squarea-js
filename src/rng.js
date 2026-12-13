// Small seedable random number generator, so game logic is reproducible in tests.

/** mulberry32: returns a function giving floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A non-deterministic rng for normal play. */
export const randomRng = () => Math.random();

/** Integer in [lo, hi] inclusive. */
export function randInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** One random element of a non-empty array. */
export function choice(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

/** Float in [lo, hi). */
export function uniform(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}
