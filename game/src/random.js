// A tiny seeded random generator (mulberry32), so a ?seed=N game always
// grows the same rain and the same staged screenshots.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one element of `items` using the generator. */
export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** An integer in [min, max] from the generator. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** True with the given probability (0..1). */
export function randomChance(rng, probability) {
  return rng() < probability;
}
