import test from "node:test";
import assert from "node:assert/strict";
import { getProvenance } from "../src/provenance/provenance-model.mjs";
import { genAllowList, genTablet } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

test("Feature: provenance-rights, Property 12: Provenance_Model notes resolve every cited source", () => {
  repeat(150, (rng) => {
    const allow = genAllowList(rng);
    const tablet = genTablet(rng);
    const p = rng.pick(tablet.passages);
    const out = getProvenance(tablet, allow, p.number);
    assert.equal(out.notes.length, p.notes.length);
    p.notes.forEach((n, i) => {
      const got = out.notes[i];
      assert.equal(got.kind, n.kind);
      assert.equal(got.text, n.text);
      assert.deepEqual(got.sources.map((s) => s.id), n.sourceIds);
      for (const s of got.sources) {
        const src = allow.sources.find((x) => x.id === s.id);
        assert.deepEqual(s, { id: src.id, what: src.what, rights: src.rights, whereVerified: src.whereVerified });
      }
    });
  });
});
