import test from "node:test";
import assert from "node:assert/strict";
import { formatReport, makeViolation, GHOST_ERROR } from "../scripts/checks/violation.mjs";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset, injectFault, withTablet, FAULT_FAMILIES } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const WORDS = ["alpha", "data/tablet.json", "passage 4 / layer newtonLatin", "line\nbreak", "tab\tsep", "ü—x", "<b>"];

function checkReport(violations) {
  const text = formatReport(violations);
  if (violations.length === 0) return assert.equal(text, "");
  const lines = text.split("\n");
  assert.equal(lines.pop(), "", "ends with one newline");
  assert.equal(lines[0], GHOST_ERROR);
  assert.equal(lines.length, 1 + violations.length);
  violations.forEach((v, i) => {
    const line = lines[i + 1];
    for (const part of [v.file, v.location, v.message]) {
      assert.ok(line.includes(part.replace(/\s*[\r\n]+\s*/g, " ")), `${JSON.stringify(part)} in ${JSON.stringify(line)}`);
    }
  });
}

test("Feature: provenance-rights, Property 20: Stderr structure is Ghost_Error plus one line per violation", () => {
  repeat(150, (rng) => {
    const n = rng.int(0, 10);
    checkReport(Array.from({ length: n }, () => makeViolation({ rule: "r", file: rng.pick(WORDS), location: rng.pick(WORDS), message: rng.pick(WORDS) })));
    // Real violations from the Validator.
    const base = genFileset(rng);
    const t = injectFault(rng, base.tablet, rng.pick(FAULT_FAMILIES)).tablet;
    checkReport(runAllChecks(memorySource(withTablet(base, t))));
  });
});
