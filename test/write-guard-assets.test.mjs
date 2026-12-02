import test from "node:test";
import assert from "node:assert/strict";
import { decide } from "../scripts/hooks/guard-write.mjs";
import { genTablet, genAllowList, SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { makeTempDir, clearDir, writeFiles } from "./fixtures/tmp.mjs";
import { payload } from "./fixtures/guard-fixture.mjs";

test("Feature: provenance-rights, Property 26: Write_Guard asset-write mapping check", () => {
  const root = makeTempDir();
  repeat(200, (rng) => {
    clearDir(root);
    const allowList = genAllowList(rng);
    allowList.sources = allowList.sources.filter(() => rng.bool(0.8));
    const tablet = genTablet(rng);
    writeFiles(root, { "data/rights-allowlist.json": JSON.stringify(allowList), "data/tablet.json": JSON.stringify(tablet) });
    const known = tablet.images.map((i) => i.file);
    const path = rng.pick([...known, "assets/sources/never-mapped.jpg", "assets/img-0.jpg", "assets/x/y.png"]);
    const ids = new Set(allowList.sources.map((s) => s.id));
    const mapped = tablet.images.some((i) => i.file === path && ids.has(i.sourceId));
    const got = decide(payload(path, "binary"), root);
    assert.equal(got.exitCode, mapped ? 0 : 2, path);
    if (!mapped) assert.ok(got.stderr.split("\n")[0].startsWith("I'm a ghost"));
    assert.ok(SOURCE_IDS.length === 4);
  });
});
