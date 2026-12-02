import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runBuild, EXPECTED_PASSAGES } from "../scripts/build-data.mjs";
import { genSourcesMd, sectionLines, LAYER_ORDER } from "./fixtures/gen-sources-md.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";

test("Feature: provenance-rights, Property 5: Data_Builder reports the exact missing item", () => {
  const root = makeTempDir();
  repeat(100, (rng) => {
    const { head, passages } = genSourcesMd(rng, EXPECTED_PASSAGES);
    const target = rng.int(1, EXPECTED_PASSAGES);
    const layer = rng.pick(LAYER_ORDER);
    const dropSection = rng.bool();
    const body = passages.flatMap((p) => {
      if (p.number !== target) return sectionLines(p);
      if (dropSection) return [];
      const lines = sectionLines(p);
      lines.splice(1 + LAYER_ORDER.indexOf(layer), 1);
      return lines;
    });
    writeFiles(root, { "research/sources.md": [...head, ...body].join("\n") + "\n" });
    fs.rmSync(path.join(root, "data"), { recursive: true, force: true });
    const { exitCode, stderr } = runBuild(root);
    assert.equal(exitCode, 2);
    assert.match(stderr, new RegExp(`passage ${target}\\b`, "i"));
    if (!dropSection) assert.ok(stderr.includes(layer), `names layer ${layer}`);
    assert.equal(fs.existsSync(path.join(root, "data", "tablet.json")), false, "no partial file");
  });
});
