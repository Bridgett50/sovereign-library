import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcesMd = fs.readFileSync(path.join(REPO, "research", "sources.md"), "utf8");

function buildReal() {
  const root = makeTempDir();
  writeFiles(root, { "research/sources.md": sourcesMd });
  const r = spawnSync(process.execPath, [path.join(REPO, "scripts", "build-data.mjs"), root], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return { root, data: JSON.parse(fs.readFileSync(path.join(root, "data", "tablet.json"), "utf8")) };
}

// Independent oracle: pull the lines straight out of sources.md.
function sourceLine(n, prefix) {
  const start = sourcesMd.indexOf(`### Passage ${n}\n`);
  const end = sourcesMd.indexOf("### Passage", start + 1);
  const section = sourcesMd.slice(start, end === -1 ? undefined : end);
  const line = section.split("\n").find((l) => l.startsWith(prefix));
  assert.ok(line, `passage ${n} ${prefix}`);
  return line.slice(line.indexOf("): ") + 3);
}

test("real build: 15 passages, three layers, literal locators and text from sources.md, Newton notes link to their folio", () => {
  const { data } = buildReal();
  assert.equal(data.passages.length, 15);
  for (const p of data.passages) {
    assert.deepEqual(Object.keys(p.layers), ["latin1541", "newtonNote", "modern"]);
    assert.equal(p.layers.latin1541.locator, "p. 363");
    assert.equal(p.layers.newtonNote.locator, p.number <= 13 ? "f. 2r" : "f. 2v");
    assert.equal(p.layers.newtonNote.link, `https://newton.dlib.indiana.edu/text/ALCH00017/normalized#f${p.number <= 13 ? "2r" : "2v"}`);
    assert.equal(p.layers.modern.locator, "this project, 2026");
    assert.equal(p.layers.latin1541.text, sourceLine(p.number, "- Latin (petreius-1541)"));
    assert.equal(p.layers.newtonNote.text, sourceLine(p.number, "- Newton's manuscript (newton-keynes-28"));
    assert.equal(p.layers.modern.text, sourceLine(p.number, "- Modern rendering (original-2026)"));
  }
});

// Which passages each tablet-level reading is offered on (research/sources.md, "Interpretations the app may offer").
const READINGS = { alch: [2, 3, 13], cosmo: [2, 9], psych: [3, 8] };

test("real build: nine Documented/Translation notes, one passage-specific Interpretation per passage plus only the tablet-level readings that fit it", () => {
  const { data } = buildReal();
  const facts = data.passages.flatMap((p) => p.notes.filter((n) => n.kind !== "Interpretation"));
  assert.equal(facts.length, 9);
  assert.equal(facts.filter((n) => n.kind === "Documented").length, 1);
  assert.match(facts.find((n) => n.kind === "Documented").text, /As above, so below/);
  for (const p of data.passages) {
    const interps = p.notes.filter((n) => n.kind === "Interpretation");
    // The tablet-level readings are scoped to the passages sources.md names, so they are no longer repeated on all 15.
    const wanted = ["passage", ...Object.entries(READINGS).filter(([, ns]) => ns.includes(p.number)).map(([k]) => k)];
    assert.deepEqual(interps.map((n) => n.id), wanted.map((k) => `p${p.number}-interp-${k}`));
    assert.ok(interps.every((n) => n.sourceIds.length === 1 && n.sourceIds[0] === "original-2026"));
    assert.deepEqual(interps.map((n) => n.isModernReading === true), wanted.map((k) => k === "psych"));
    // Facts come before any Interpretation.
    const firstInterp = p.notes.findIndex((n) => n.kind === "Interpretation");
    assert.ok(p.notes.slice(firstInterp).every((n) => n.kind === "Interpretation"));
  }
  // Differences land on the passage that sources.md names.
  const where = Object.fromEntries(facts.map((n) => [n.id.split("-").pop(), Number(n.id.match(/^p(\d+)/)[1])]));
  assert.deepEqual(where, { 1: 1, 2: 3, 3: 3, 4: 6, 5: 7, 6: 11, 7: 13, 8: 15, 9: 2 });
});

test("real build: seven images (two sources, five decorative), and the committed data/tablet.json is up to date", () => {
  const { data } = buildReal();
  assert.deepEqual(data.images.map((i) => [i.id, i.role]), [
    ["petreius-page-363", "source-page"],
    ["khunrath-engraving-1609", "context"],
    ["concept-bg-chamber", "decorative-art"],
    ["concept-brass-projector", "decorative-art"],
    ["concept-lantern-beam", "decorative-art"],
    ["concept-papyrus-sheet", "decorative-art"],
    ["concept-papyrus-tall", "decorative-art"],
  ]);
  const committed = fs.readFileSync(path.join(REPO, "data", "tablet.json"), "utf8");
  assert.equal(committed, JSON.stringify(data, null, 2) + "\n");
});

test("real build: plainSense and the passage-specific Interpretation come verbatim from sources.md", () => {
  const { data } = buildReal();
  for (const p of data.passages) {
    assert.deepEqual(p.plainSense, {
      text: sourceLine(p.number, "- Plain sense (original-2026)"),
      sourceId: "original-2026",
      locator: "this project, 2026",
    });
    const own = p.notes.find((n) => n.id === `p${p.number}-interp-passage`);
    assert.equal(own.kind, "Interpretation");
    assert.equal(own.text, sourceLine(p.number, "- Interpretation (original-2026)"));
  }
});

test("real build: every passage has an approximate source region on the 1541 page", () => {
  const { data } = buildReal();
  for (const p of data.passages) {
    const r = p.sourceRegion;
    assert.equal(r.approximate, true);
    assert.equal(r.sourceId, "petreius-1541");
    assert.equal(r.imageId, "petreius-page-363");
    for (const k of ["xPct", "yPct", "widthPct", "heightPct"]) assert.ok(r[k] >= 0 && r[k] <= 100, `${p.number} ${k}`);
    assert.ok(r.xPct + r.widthPct <= 100 && r.yPct + r.heightPct <= 100);
  }
  // Regions follow reading order down the page.
  const ys = data.passages.map((p) => p.sourceRegion.yPct);
  assert.deepEqual([...ys].sort((a, b) => a - b), ys);
});
