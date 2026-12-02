import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runBuild } from "../scripts/build-data.mjs";
import { genSourcesMd } from "./fixtures/gen-sources-md.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";

test("Feature: provenance-rights, Property 4: Data_Builder idempotence", () => {
  const root = makeTempDir();
  repeat(100, (rng) => {
    const { md, passages } = genSourcesMd(rng);
    writeFiles(root, { "research/sources.md": md });
    const out = path.join(root, "data", "tablet.json");
    assert.equal(runBuild(root, { expectedPassages: passages.length }).exitCode, 0);
    const first = fs.readFileSync(out);
    assert.equal(runBuild(root, { expectedPassages: passages.length }).exitCode, 0);
    const second = fs.readFileSync(out);
    assert.ok(first.equals(second));
    assert.equal(first.at(-1), 0x0a, "ends with a newline");
  });
});
