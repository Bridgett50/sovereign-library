import test from "node:test";
import assert from "node:assert/strict";
import { getProvenance, MODERN_DISCLOSURE } from "../src/provenance/provenance-model.mjs";
import { genAllowList, genTablet, SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

test("Feature: provenance-rights, Property 13: Modern-rendering disclosure is attached exactly where expected", () => {
  repeat(150, (rng) => {
    const allow = genAllowList(rng);
    const tablet = genTablet(rng);
    const p = rng.pick(tablet.passages);
    for (const layer of Object.values(p.layers)) layer.sourceId = rng.pick(SOURCE_IDS); // any mix
    const { records } = getProvenance(tablet, allow, p.number);
    assert.equal(records.length, 4);
    for (const r of records) {
      assert.equal(r.disclosure !== null, r.sourceId === "original-2026");
      if (r.disclosure !== null) assert.equal(r.disclosure, MODERN_DISCLOSURE);
    }
  });
});
