// Tiny property-test helper: seeded PRNG + repeat(n, fn).
// The seed is printed once per call. Re-run a failure with TEST_SEED=<seed> node --test.

import { randomInt } from "node:crypto";

export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), // inclusive
    bool: (p = 0.5) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    str(len, alphabet) {
      let s = "";
      for (let i = 0; i < len; i++) s += alphabet[Math.floor(next() * alphabet.length)];
      return s;
    },
    shuffle(arr) {
      const out = [...arr];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

export function repeat(times, fn, label = "") {
  const seed = process.env.TEST_SEED ? Number(process.env.TEST_SEED) : randomInt(1, 2 ** 31);
  console.log(`# seed=${seed}${label ? " " + label : ""}`);
  const rng = makeRng(seed);
  for (let i = 0; i < times; i++) {
    try {
      fn(rng, i);
    } catch (err) {
      err.message = `[seed=${seed} iteration=${i}] ${err.message}`;
      throw err;
    }
  }
}
