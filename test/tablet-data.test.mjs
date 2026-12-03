// scroll-projector Requirement 1 & 2: integrity of the committed data/tablet.json.
import test from "node:test";
import assert from "node:assert/strict";
import { realAllowList, realTablet, readRepoFile } from "./fixtures/repo.mjs";

const tablet = realTablet();
const sources = readRepoFile("research/sources.md");
const allowIds = new Set(realAllowList().sources.map((s) => s.id));
const LAYERS = ["latin1541", "newtonNote", "modern"];

test("exactly 15 passages numbered 1 to 15", () => {
  assert.deepEqual(tablet.passages.map((p) => p.number), Array.from({ length: 15 }, (_, i) => i + 1));
});

test("every layer and plain sense is non-empty and appears verbatim in research/sources.md", () => {
  for (const p of tablet.passages) {
    for (const key of LAYERS) {
      const t = p.layers[key].text;
      assert.ok(typeof t === "string" && t.trim().length > 0, `${p.number} ${key}`);
      assert.ok(sources.includes(t), `passage ${p.number} ${key} is verbatim`);
    }
    assert.ok(sources.includes(`- Plain sense (original-2026): ${p.plainSense.text}`), `passage ${p.number} plain sense`);
  }
});

test("every source id in the data is on the allow-list (the five steering ids)", () => {
  assert.deepEqual([...allowIds].sort(), ["concept-art-chatgpt-2026", "khunrath-1609", "newton-keynes-28", "original-2026", "petreius-1541"]);
  const ids = [];
  for (const p of tablet.passages) {
    for (const key of LAYERS) ids.push(p.layers[key].sourceId);
    ids.push(p.plainSense.sourceId, p.sourceRegion.sourceId);
    for (const n of p.notes) ids.push(...n.sourceIds);
  }
  for (const img of tablet.images) ids.push(img.sourceId);
  for (const id of ids) assert.ok(allowIds.has(id), id);
});

test("all nine difference notes attach to a passage from 1 to 15", () => {
  const facts = tablet.passages.flatMap((p) => p.notes.filter((n) => n.kind !== "Interpretation").map((n) => ({ ...n, passage: p.number })));
  assert.equal(facts.length, 9);
  assert.ok(facts.every((n) => n.passage >= 1 && n.passage <= 15));
  assert.equal(facts.filter((n) => n.passage === 3).length, 2);
});

test("every Interpretation is labelled and cites only original-2026; the contemplative one is marked modern", () => {
  for (const p of tablet.passages) {
    const interps = p.notes.filter((n) => n.kind === "Interpretation");
    assert.ok(interps.length >= 1);
    assert.ok(interps.every((n) => n.sourceIds.length === 1 && n.sourceIds[0] === "original-2026"));
    // Only the contemplative reading is marked modern, and only where sources.md offers it.
    assert.ok(interps.every((n) => (n.isModernReading === true) === /^Contemplative/.test(n.text)));
    assert.ok(interps.every((n) => sources.includes(n.text) || /^Contemplative|^Alchemical|^Cosmological/.test(n.text)));
  }
});

test("both images are present with credit and rights status", () => {
  const byRole = Object.fromEntries(tablet.images.map((i) => [i.sourceId, i]));
  assert.ok(byRole["petreius-1541"].credit && byRole["petreius-1541"].rightsStatus === "Public domain");
  assert.ok(byRole["khunrath-1609"].credit);
  assert.equal(byRole["khunrath-1609"].rightsStatus, "Public domain in the United States (per Houghton Library, via Wikimedia Commons)");
});
