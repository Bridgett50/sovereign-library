import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset, withTablet, SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const MAP = { latin1541: "petreius-1541", newtonLatin: "newton-keynes-28", newtonEnglish: "newton-keynes-28", modern: "original-2026" };

test("Feature: provenance-rights, Property 7: Layer-to-source mapping invariant", () => {
  repeat(150, (rng) => {
    const base = genFileset(rng);
    const mappingFor = (files) => runAllChecks(memorySource(files)).filter((v) => v.rule === "source.layer-mapping");
    assert.deepEqual(mappingFor(base.files), [], "correct mapping never violates");
    const t = structuredClone(base.tablet);
    const p = rng.pick(t.passages);
    const key = rng.pick(Object.keys(MAP));
    const wrong = rng.pick(SOURCE_IDS.filter((id) => id !== MAP[key]));
    p.layers[key].sourceId = wrong;
    const found = mappingFor(withTablet(base, t));
    assert.equal(found.length, 1);
    assert.equal(found[0].location, `passage ${p.number} / layer ${key}`);
  });
});
