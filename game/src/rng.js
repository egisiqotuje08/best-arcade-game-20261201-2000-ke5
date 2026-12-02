// rng.js — a tiny seeded random generator so every run and screenshot is
// reproducible from the ?seed= parameter (mulberry32).

export function makeSeededRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngRange(rng, low, high) {
  return low + rng() * (high - low);
}

export function rngPick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function rngShuffle(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
