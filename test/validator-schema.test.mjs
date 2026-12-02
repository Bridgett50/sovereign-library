import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset, injectFault, withTablet, FAULT_FAMILIES, SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const run = (files) => runAllChecks(memorySource(files));

// Independent reference predicate for the fault families of Property 6.
function oracleValid(t, allowIds) {
  const str = (v) => typeof v === "string" && v.trim() !== "";
  const MAP = { latin1541: "petreius-1541", newtonLatin: "newton-keynes-28", newtonEnglish: "newton-keynes-28", modern: "original-2026" };
  const nums = t.passages.map((p) => p.number);
  if (new Set(nums).size !== nums.length) return false;
  for (const p of t.passages) {
    if (!Number.isInteger(p.number) || p.number < 1 || p.number > 15) return false;
    for (const [k, sid] of Object.entries(MAP)) {
      const l = p.layers[k];
      if (!l || !str(l.text) || !str(l.locator) || l.sourceId !== sid || !allowIds.has(l.sourceId)) return false;
    }
    for (const n of p.notes) {
      if (!["Documented", "Translation note", "Interpretation"].includes(n.kind) || !str(n.text)) return false;
      if (!Array.isArray(n.sourceIds) || !n.sourceIds.length || !n.sourceIds.every((s) => allowIds.has(s))) return false;
      if (n.kind === "Interpretation" && !n.sourceIds.includes("original-2026")) return false;
    }
  }
  for (const i of t.images) {
    for (const f of ["id", "file", "title", "sourceId", "credit", "rightsStatus", "role"]) if (!str(i[f])) return false;
    if (!allowIds.has(i.sourceId)) return false;
  }
  return true;
}

test("a clean generated fixture yields zero Violations", () => {
  repeat(100, (rng) => {
    const fs = genFileset(rng);
    assert.deepEqual(run(fs.files), []);
  });
});

test("Feature: provenance-rights, Property 6: Tablet-data shape and reference-integrity oracle equivalence", () => {
  const allowIds = new Set(SOURCE_IDS);
  repeat(300, (rng) => {
    const base = genFileset(rng);
    const faulty = rng.bool(0.8);
    let tablet = base.tablet;
    let expected = null;
    if (faulty) {
      expected = injectFault(rng, base.tablet, rng.pick(FAULT_FAMILIES));
      tablet = expected.tablet;
    }
    const found = run(withTablet(base, tablet));
    assert.equal(found.length === 0, oracleValid(tablet, allowIds), JSON.stringify(found));
    if (expected) {
      assert.ok(
        found.some((v) => v.rule === expected.rule && v.location.includes(expected.where) && v.file === "data/tablet.json"),
        `expected ${expected.rule} at ${expected.where}; got ${JSON.stringify(found)}`,
      );
    } else {
      assert.equal(found.length, 0);
    }
  });
});
