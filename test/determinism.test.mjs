import test from "node:test";
import assert from "node:assert/strict";
import { getProvenance } from "../src/provenance/provenance-model.mjs";
import { getCredits } from "../src/credits/credits-model.mjs";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset, injectFault, withTablet, FAULT_FAMILIES } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

test("Feature: provenance-rights, Property 15: Pure-function determinism", () => {
  repeat(120, (rng) => {
    const { allowList, tablet, files } = genFileset(rng);
    const before = JSON.stringify([allowList, tablet]);
    const n = rng.pick(tablet.passages).number;
    assert.deepEqual(getProvenance(tablet, allowList, n), getProvenance(tablet, allowList, n));
    assert.deepEqual(getCredits(tablet, allowList), getCredits(tablet, allowList));
    assert.equal(JSON.stringify([allowList, tablet]), before, "inputs are not mutated");
    // Mutating a result does not reach back into the data.
    const out = getProvenance(tablet, allowList, n);
    out.records[0].what = "changed";
    out.notes[0].sources[0].what = "changed";
    assert.equal(JSON.stringify([allowList, tablet]), before);

    const bad = withTablet({ files }, injectFault(rng, tablet, rng.pick(FAULT_FAMILIES)).tablet);
    for (const f of [files, bad]) {
      assert.deepEqual(runAllChecks(memorySource(f)), runAllChecks(memorySource(f)));
    }
  });
});
