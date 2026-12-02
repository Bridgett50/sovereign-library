import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

// Independent reference predicate, written straight from Requirement 1.
function oracleValid(v) {
  if (v === null || typeof v !== "object" || Array.isArray(v) || !Array.isArray(v.sources)) return false;
  if (v.sources.length !== 4) return false;
  const ids = [];
  for (const s of v.sources) {
    if (s === null || typeof s !== "object" || Array.isArray(s)) return false;
    for (const f of ["id", "what", "rights", "whereVerified"]) {
      if (typeof s[f] !== "string" || s[f].trim() === "") return false;
    }
    ids.push(s.id);
  }
  return [...ids].sort().join() === [...SOURCE_IDS].sort().join();
}

function gen(rng) {
  if (rng.bool(0.04)) return rng.pick([null, [], "x", 5, {}, { sources: "no" }]);
  const ids = [...SOURCE_IDS];
  if (rng.bool(0.2)) ids.pop();
  if (rng.bool(0.2)) ids.push(rng.pick([...SOURCE_IDS, "hortulanus-1931"]));
  const sources = ids.map((id) => {
    const s = { id, what: "w", rights: "r", whereVerified: "v" };
    if (rng.bool(0.1)) delete s[rng.pick(["id", "what", "rights", "whereVerified"])];
    if (rng.bool(0.08)) s[rng.pick(["what", "rights", "whereVerified"])] = rng.pick([1, null, "", "  "]);
    return s;
  });
  if (rng.bool(0.05)) sources[0] = rng.pick([null, "x", []]);
  return { version: 1, sources };
}

test("Feature: provenance-rights, Property 1: Allow-list schema oracle equivalence", () => {
  let valid = 0;
  repeat(300, (rng) => {
    const obj = gen(rng);
    const src = memorySource({ "data/rights-allowlist.json": JSON.stringify(obj) });
    const found = runAllChecks(src).filter((v) => v.rule.startsWith("allowlist."));
    if (oracleValid(obj)) valid++;
    assert.equal(found.length === 0, oracleValid(obj), JSON.stringify(obj) + " -> " + JSON.stringify(found));
  });
  assert.ok(valid > 20, "the generator reaches the valid case");
});
