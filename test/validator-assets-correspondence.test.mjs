import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createFsSource } from "../scripts/checks/file-source.mjs";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { genFileset } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { makeTempDir, clearDir, writeFiles } from "./fixtures/tmp.mjs";

const UNIVERSE = ["assets/a.jpg", "assets/b.png", "assets/sub/c.jpg", "assets/sub/deep/d.jpg", "assets/e.webp"];

test("Feature: provenance-rights, Property 21: Asset-file and Image_Entry correspondence", () => {
  const root = makeTempDir();
  repeat(100, (rng) => {
    clearDir(root);
    const base = genFileset(rng);
    const onDisk = UNIVERSE.filter(() => rng.bool());
    const images = [];
    for (let i = 0, n = rng.int(0, 6); i < n; i++) {
      images.push({
        ...base.tablet.images[0],
        id: rng.bool(0.2) && images.length ? rng.pick(images).id : `i${i}`,
        file: rng.bool(0.8) ? rng.pick(UNIVERSE) : "assets/never-written.jpg",
        sourceId: "original-2026",
        role: "context",
      });
    }
    const tablet = { ...base.tablet, images };
    const files = { "data/rights-allowlist.json": JSON.stringify(base.allowList), "data/tablet.json": JSON.stringify(tablet) };
    for (const f of onDisk) files[f] = "x";
    writeFiles(root, files);
    fs.mkdirSync(path.join(root, "assets"), { recursive: true });

    const found = runAllChecks(createFsSource(root)).filter((v) => v.rule.startsWith("assets."));
    const by = (rule) => found.filter((v) => v.rule === "assets." + rule);

    const mapped = new Set(images.map((i) => i.file));
    const unmapped = onDisk.filter((f) => !mapped.has(f)).sort();
    assert.deepEqual(by("unmapped-file").map((v) => v.file).sort(), unmapped);

    const missing = images.filter((i) => !onDisk.includes(i.file)).map((i) => `image ${i.id}`).sort();
    assert.deepEqual(by("missing-file").map((v) => v.location).sort(), missing);

    const dupes = (key) => images.length - new Set(images.map((i) => i[key])).size;
    assert.equal(by("duplicate-id").length, dupes("id"));
    assert.equal(by("duplicate-file").length, dupes("file"));

    if (!unmapped.length && !missing.length && !dupes("id") && !dupes("file")) assert.equal(found.length, 0);
  });
});
