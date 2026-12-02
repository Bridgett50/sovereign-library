import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset, injectFault, withTablet, FAULT_FAMILIES } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { runNode } from "./fixtures/repo.mjs";
import { makeTempDir, clearDir, writeFiles } from "./fixtures/tmp.mjs";
import { GHOST_ERROR } from "../src/shared/ghost-messages.mjs";

// Faults beyond Property 6: mapping, roles, interpretation, assets.
const EXTRA = ["layer-mapping", "khunrath-role", "petreius-role", "interpretation", "unmapped-asset", "missing-asset", "path-escape", "duplicate-image"];

function faultyFiles(rng, base, family) {
  if (FAULT_FAMILIES.includes(family)) return withTablet(base, injectFault(rng, base.tablet, family).tablet);
  const t = structuredClone(base.tablet);
  const files = { ...base.files };
  const img = t.images[0];
  switch (family) {
    case "layer-mapping": rng.pick(t.passages).layers.modern.sourceId = "petreius-1541"; break;
    case "khunrath-role": img.sourceId = "khunrath-1609"; img.role = "source-page"; break;
    case "petreius-role": img.sourceId = "petreius-1541"; img.role = "context"; break;
    case "interpretation": t.passages[0].notes = [{ id: "i", kind: "Interpretation", text: "t", sourceIds: ["petreius-1541"] }]; break;
    case "unmapped-asset": files["assets/stray.jpg"] = "x"; break;
    case "missing-asset": delete files[img.file]; break;
    case "path-escape": img.file = "assets/../data/tablet.json"; break;
    case "duplicate-image": t.images.push({ ...img }); break;
  }
  files["data/tablet.json"] = JSON.stringify(t);
  return files;
}

test("Feature: provenance-rights, Property 19: Validator exit status tracks fixture validity (in-process)", () => {
  repeat(200, (rng) => {
    const base = genFileset(rng);
    assert.deepEqual(runAllChecks(memorySource(base.files)), []);
    const family = rng.pick([...FAULT_FAMILIES, ...EXTRA]);
    const found = runAllChecks(memorySource(faultyFiles(rng, base, family)));
    assert.ok(found.length > 0, family);
  });
});

test("Feature: provenance-rights, Property 19: Validator exit status tracks fixture validity (CLI)", () => {
  const root = makeTempDir();
  repeat(20, (rng) => {
    clearDir(root);
    const base = genFileset(rng);
    writeFiles(root, base.files);
    const ok = runNode("scripts/validate.mjs", [root]);
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(ok.stdout.trim().split("\n").length, 1);
    clearDir(root);
    writeFiles(root, faultyFiles(rng, base, rng.pick([...FAULT_FAMILIES, ...EXTRA])));
    const bad = runNode("scripts/validate.mjs", [root]);
    assert.equal(bad.status, 2);
    assert.equal(bad.stderr.split("\n")[0], GHOST_ERROR);
  });
});
