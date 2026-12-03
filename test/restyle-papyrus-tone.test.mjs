// The papyrus contrast test samples measurements of the real WebP files. Node cannot decode WebP, so
// scripts/papyrus-tone.py (Pillow) measures them. This test fails when a file changes without a re-measure.
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { REPO, readRepoFile } from "./fixtures/repo.mjs";

const measured = JSON.parse(readRepoFile("test/fixtures/papyrus-tone.json"));

test("the tone measurements belong to the papyrus files in the repo (re-run scripts/papyrus-tone.py after changing one)", () => {
  assert.deepEqual(Object.keys(measured.files).sort(), ["assets/art/papyrus-sheet.webp", "assets/art/papyrus-tall.webp"]);
  for (const [rel, info] of Object.entries(measured.files)) {
    const sha = crypto.createHash("sha256").update(fs.readFileSync(path.join(REPO, rel))).digest("hex");
    assert.equal(sha, info.sha256, `${rel} changed since it was measured: run python3 scripts/papyrus-tone.py`);
  }
});

test("the measured tones are real papyrus colours: a golden-brown mean and a darker 0.5 percent", () => {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const [rel, info] of Object.entries(measured.files)) {
    assert.match(info.mean, /^#[0-9a-f]{6}$/);
    assert.match(info.darkest, /^#[0-9a-f]{6}$/);
    assert.ok(lum(info.darkest) < lum(info.mean), rel);
    assert.ok(info.opaqueShare > 0.9, `${rel}: the text area is almost all opaque papyrus`);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(info.mean.slice(i, i + 2), 16));
    assert.ok(r > g && g > b, `${rel}: warm golden-brown, not grey`);
  }
});
