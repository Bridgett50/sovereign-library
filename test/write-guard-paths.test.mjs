import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { decide } from "../scripts/hooks/guard-write.mjs";
import { injectFault, FAULT_FAMILIES } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { makeTempDir } from "./fixtures/tmp.mjs";
import { payload, writeFixture } from "./fixtures/guard-fixture.mjs";

test("Feature: provenance-rights, Property 27: Write_Guard path normalization is equivalence-preserving", () => {
  const root = makeTempDir();
  repeat(120, (rng) => {
    const base = writeFixture(root, rng);
    fs.symlinkSync(path.join(root, "data"), path.join(root, "datalink"));
    fs.symlinkSync(path.join(root, "assets"), path.join(root, "assetlink"));
    fs.symlinkSync(path.join(root, "data", "tablet.json"), path.join(root, "tablet-link.json"));
    const mappedAsset = base.tablet.images[0].file;
    const canonical = rng.pick(["data/tablet.json", "data/rights-allowlist.json", mappedAsset, "assets/sources/unmapped.jpg"]);
    const spellings = [
      "./" + canonical,
      canonical.replace("/", "/x/../"),
      "data/../" + canonical,
      path.join(root, canonical),
      path.join(root, "src", "..", canonical),
      canonical.replace(/^data\//, "datalink/").replace(/^assets\//, "assetlink/"),
    ];
    if (canonical === "data/tablet.json") spellings.push("tablet-link.json");
    const text = canonical === "data/tablet.json" ? JSON.stringify(rng.bool() ? injectFault(rng, base.tablet, rng.pick(FAULT_FAMILIES)).tablet : base.tablet) : canonical === "data/rights-allowlist.json" ? JSON.stringify(rng.bool() ? base.allowList : { sources: [] }) : "bin";
    const expected = decide(payload(canonical, text), root);
    for (const s of spellings) assert.deepEqual(decide(payload(s, text), root), expected, s);
    for (const l of ["datalink", "assetlink", "tablet-link.json"]) fs.rmSync(path.join(root, l));
  });
});
