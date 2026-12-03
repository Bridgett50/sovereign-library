// R8: the four decorative art files stay small, are valid WebP, and are wired into the stylesheets.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { REPO, readRepoFile, realTablet } from "./fixtures/repo.mjs";
import { urlsIn, resolveUrl, ruleBody } from "./fixtures/css-parse.mjs";

const ART_DIR = "assets/art";
const EXPECTED = ["bg-chamber.webp", "brass-projector.webp", "lantern-beam.webp", "papyrus-sheet.webp", "papyrus-tall.webp"];
const MAX_BYTES = 409600; // 400 KiB
const SHEETS = ["styles/library.css", "styles/provenance.css"];

const read = (rel) => fs.readFileSync(path.join(REPO, rel));
const isWebp = (buf) => buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP";

// Dimensions from the first chunk: VP8X (canvas), VP8L (lossless) or VP8 (lossy). null if unknown.
function webpSize(buf) {
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (chunk === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  return null;
}

test("webpSize reads the three chunk layouts", () => {
  const vp8x = Buffer.alloc(32);
  vp8x.write("RIFF", 0, "ascii"); vp8x.write("WEBP", 8, "ascii"); vp8x.write("VP8X", 12, "ascii");
  vp8x.writeUIntLE(384, 24, 3); vp8x.writeUIntLE(349, 27, 3);
  assert.deepEqual(webpSize(vp8x), { width: 385, height: 350 });
  const vp8l = Buffer.alloc(32);
  vp8l.write("RIFF", 0, "ascii"); vp8l.write("WEBP", 8, "ascii"); vp8l.write("VP8L", 12, "ascii");
  vp8l.writeUInt32LE((349 << 14) | 384, 21);
  assert.deepEqual(webpSize(vp8l), { width: 385, height: 350 });
  const vp8 = Buffer.alloc(32);
  vp8.write("RIFF", 0, "ascii"); vp8.write("WEBP", 8, "ascii"); vp8.write("VP8 ", 12, "ascii");
  vp8.writeUInt16LE(385, 26); vp8.writeUInt16LE(350, 28);
  assert.deepEqual(webpSize(vp8), { width: 385, height: 350 });
  assert.equal(webpSize(Buffer.alloc(32)), null);
});

test("budget: exactly the five art files, each under 400 KiB and a valid WebP", () => {
  assert.deepEqual(fs.readdirSync(path.join(REPO, ART_DIR)).sort(), EXPECTED);
  for (const name of EXPECTED) {
    const buf = read(`${ART_DIR}/${name}`);
    assert.ok(buf.length < MAX_BYTES, `${name} is ${buf.length} bytes`);
    assert.ok(isWebp(buf), `${name} has the RIFF/WEBP signature`);
  }
});

test("budget: the files equal the images[].file values with role decorative-art", () => {
  const decorative = realTablet().images.filter((i) => i.role === "decorative-art").map((i) => i.file);
  assert.deepEqual([...decorative].sort(), EXPECTED.map((n) => `${ART_DIR}/${n}`));
  assert.equal(new Set(decorative).size, 5);
});

test("references: each art file is the target of some url() in the stylesheets", () => {
  const targets = new Set();
  for (const sheet of SHEETS) for (const u of urlsIn(readRepoFile(sheet))) targets.add(resolveUrl(sheet, u));
  for (const name of EXPECTED) assert.ok(targets.has(`${ART_DIR}/${name}`), `no url() reaches ${name}`);
});

test("references: every url() into assets/ names an existing images[] file, and none is external", () => {
  const mapped = new Set(realTablet().images.map((i) => i.file));
  for (const sheet of SHEETS) {
    for (const u of urlsIn(readRepoFile(sheet))) {
      assert.doesNotMatch(u, /^(https?:|\/\/|data:)/i, `${sheet}: ${u}`);
      const target = resolveUrl(sheet, u);
      if (target.startsWith("assets/")) {
        assert.ok(fs.existsSync(path.join(REPO, target)), `${sheet}: ${u} does not exist`);
        assert.ok(mapped.has(target), `${sheet}: ${u} is not named by an images[] entry`);
      }
    }
  }
});

test("shape: the projector sprite is 385 by 350 and the CSS box keeps that aspect ratio", () => {
  const buf = read(`${ART_DIR}/brass-projector.webp`);
  assert.deepEqual(webpSize(buf), { width: 385, height: 350 });
  const body = ruleBody(readRepoFile("styles/library.css"), ".projector-device");
  assert.ok(body, ".projector-device rule");
  assert.match(body, /aspect-ratio:\s*385\s*\/\s*350/);
});
