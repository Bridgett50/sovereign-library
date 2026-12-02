import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCell, parseSteeringTable } from "../scripts/checks/allow-list.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const CHARS = "abcdefghijklmnopqrstuvwxyz ABC.,:;()_\"'—ü/-";

test("Feature: provenance-rights, Property 2: Allow-list text normalization equivalence", () => {
  repeat(200, (rng) => {
    const core = rng.str(rng.int(1, 30), CHARS).trim() || "x"; // no "*" in the alphabet
    const stars = "*".repeat(rng.int(0, 3));
    const pad = () => rng.str(rng.int(0, 3), " \t");
    const wrapped = `${pad()}${stars}${core}${stars}${pad()}`;
    assert.equal(normalizeCell(wrapped), core);
    // Through the row splitter as well.
    const rows = parseSteeringTable(`| id | What | Rights | Where verified |\n|---|---|---|---|\n| a-1 |${wrapped}| ${stars}${core}${stars} | ${core} |`);
    assert.deepEqual(rows, [{ id: "a-1", what: core, rights: core, whereVerified: core }]);
  });
});
