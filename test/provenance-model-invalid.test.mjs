import test from "node:test";
import assert from "node:assert/strict";
import { getProvenance, UNKNOWN_PASSAGE_MESSAGE } from "../src/provenance/provenance-model.mjs";
import { genAllowList, genTablet } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const FIXED = [0, 16, -1, 1.5, NaN, Infinity, -Infinity, "3", "", null, undefined, true, [], {}, [1], "abc", 1e9, -0.5, 15.0001];

test("Feature: provenance-rights, Property 14: Invalid passage numbers always produce the ghost message and no records", () => {
  repeat(200, (rng) => {
    const allow = genAllowList(rng);
    const tablet = genTablet(rng);
    const bad = rng.bool(0.4)
      ? rng.pick(FIXED)
      : rng.pick([() => rng.int(-1000, 0), () => rng.int(16, 5000), () => rng.int(1, 15) + 0.5, () => String(rng.int(1, 15))])();
    const out = getProvenance(tablet, allow, bad);
    assert.deepEqual(out.records, []);
    assert.deepEqual(out.notes, []);
    assert.equal(out.message, UNKNOWN_PASSAGE_MESSAGE);
    assert.equal(out.message, "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15.");
  });
  // Bad data arguments never throw either.
  for (const t of [null, undefined, {}, { passages: null }, { passages: [null] }]) {
    assert.doesNotThrow(() => getProvenance(t, null, 3));
    assert.equal(getProvenance(t, null, 3).message, UNKNOWN_PASSAGE_MESSAGE);
  }
});
