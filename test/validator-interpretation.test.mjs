import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset, withTablet, SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

test("Feature: provenance-rights, Property 9: Interpretation notes must cite the modern source", () => {
  repeat(200, (rng) => {
    const base = genFileset(rng);
    const t = structuredClone(base.tablet);
    const p = rng.pick(t.passages);
    let sourceIds = SOURCE_IDS.filter(() => rng.bool());
    if (!sourceIds.length) sourceIds = [rng.pick(SOURCE_IDS)];
    p.notes = [{ id: "x", kind: "Interpretation", text: "t", sourceIds }];
    const found = runAllChecks(memorySource(withTablet(base, t))).filter((v) => v.rule === "tablet.interpretation-source");
    assert.equal(found.length > 0, !sourceIds.includes("original-2026"));
  });
});
