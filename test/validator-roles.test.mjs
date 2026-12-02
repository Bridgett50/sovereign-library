import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset, withTablet } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const rules = (files) => runAllChecks(memorySource(files)).map((v) => v.rule);

test("Feature: provenance-rights, Property 8: Source-specific role constraints", () => {
  repeat(150, (rng) => {
    const base = genFileset(rng);
    const t = structuredClone(base.tablet);
    const img = rng.pick(t.images);
    const role = rng.pick(["context", "source-page", "banner", "", null]);
    const sourceId = rng.pick(["khunrath-1609", "petreius-1541", "newton-keynes-28", "original-2026"]);
    img.sourceId = sourceId;
    if (role === null) delete img.role;
    else img.role = role;
    const found = rules(withTablet(base, t));
    assert.equal(found.includes("source.khunrath-role"), sourceId === "khunrath-1609" && role !== "context");
    assert.equal(found.includes("source.petreius-role"), sourceId === "petreius-1541" && role !== "source-page");
    // original-2026 art and Newton images carry no role restriction here.
    if (sourceId === "original-2026" && ["context", "source-page"].includes(role)) {
      assert.equal(found.filter((r) => r.startsWith("source.")).length, 0);
    }
  });
});

test("Feature: provenance-rights, Property 8 (text): no Layer or Note may cite khunrath-1609", () => {
  repeat(100, (rng) => {
    const base = genFileset(rng);
    const t = structuredClone(base.tablet);
    const p = rng.pick(t.passages);
    if (rng.bool()) p.layers[rng.pick(Object.keys(p.layers))].sourceId = "khunrath-1609";
    else p.notes[0].sourceIds.push("khunrath-1609");
    assert.ok(rules(withTablet(base, t)).includes("source.khunrath-not-text"));
  });
});
