import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const KEYS = ["passages", "images", "layers", "notes", "sourceIds", "latin1541", "modern", "number", "text", "file", "sources", "id", "kind", "role", "__proto__", "x"];

function junk(rng, depth = 0) {
  const k = rng.int(0, depth > 3 ? 4 : 7);
  if (k === 0) return null;
  if (k === 1) return rng.int(-5, 20);
  if (k === 2) return rng.pick(["", "a", "<script>", "assets/../x", "Documented"]);
  if (k === 3) return rng.bool();
  if (k === 4) return rng.pick([1.5, -0, 1e300]);
  if (k === 5) return Array.from({ length: rng.int(0, 4) }, () => junk(rng, depth + 1));
  const o = {};
  for (let i = 0, n = rng.int(0, 5); i < n; i++) o[rng.pick(KEYS)] = junk(rng, depth + 1);
  return o;
}

test("Feature: provenance-rights, Property 23: The Validator never throws on malformed input", () => {
  repeat(300, (rng) => {
    const base = genFileset(rng);
    const files = { ...base.files };
    // Mutate a clean tablet with junk at a random path, or replace parts wholesale.
    const t = structuredClone(base.tablet);
    const mode = rng.int(0, 3);
    if (mode === 0) files["data/tablet.json"] = JSON.stringify(junk(rng));
    else if (mode === 1) {
      t[rng.pick(["passages", "images"])] = junk(rng);
      files["data/tablet.json"] = JSON.stringify(t);
    } else if (mode === 2) {
      const p = rng.pick(t.passages);
      p[rng.pick(["layers", "notes", "number"])] = junk(rng);
      rng.pick(t.images)[rng.pick(["file", "sourceId", "role", "id"])] = junk(rng);
      files["data/tablet.json"] = JSON.stringify(t);
    } else {
      files["data/tablet.json"] = rng.pick(["", "{", "null", "[1,2", "\u0000"]);
      files["data/rights-allowlist.json"] = JSON.stringify(junk(rng));
    }
    const found = runAllChecks(memorySource(files));
    assert.ok(Array.isArray(found));
    for (const v of found) assert.deepEqual(Object.keys(v).sort(), ["file", "location", "message", "rule"]);
  });
});
