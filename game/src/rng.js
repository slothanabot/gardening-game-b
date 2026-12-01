// Seeded random numbers (mulberry32) so weather, prices and orders are
// deterministic for a given seed and day. No Math.random in game logic.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One deterministic stream per (seed, day): the same day always rolls the same.
export function dayRandom(seed, day) {
  return mulberry32((seed ^ Math.imul(day + 1, 2654435761)) >>> 0);
}
