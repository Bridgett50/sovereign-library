import test from "node:test";
import assert from "node:assert/strict";
import { getProvenance, LAYER_LABELS, MODERN_DISCLOSURE, UNKNOWN_PASSAGE_MESSAGE } from "../src/provenance/provenance-model.mjs";
import { getCredits } from "../src/credits/credits-model.mjs";
import { realAllowList, realTablet } from "./fixtures/repo.mjs";

const allow = realAllowList();
const tablet = realTablet();

test("layer labels follow Requirements 4.7 to 4.9", () => {
  assert.equal(LAYER_LABELS.modern, "Modern rendering (original to this project)");
  assert.match(LAYER_LABELS.newtonNote, /^Newton's manuscript, Keynes MS 28, in our own words/);
  assert.match(LAYER_LABELS.newtonNote, /linked, not copied/);
  assert.match(LAYER_LABELS.latin1541, /1541 Petreius page/);
  assert.match(LAYER_LABELS.latin1541, /abbreviations expanded/);
});

test("the real data gives three records for each of passages 1 to 15", () => {
  for (let n = 1; n <= 15; n++) {
    const out = getProvenance(tablet, allow, n);
    assert.equal(out.passage, n);
    assert.equal(out.message, null);
    assert.deepEqual(out.records.map((r) => r.layerKey), ["latin1541", "newtonNote", "modern"]);
    for (const r of out.records) {
      assert.ok(r.what && r.rights && r.whereVerified && r.locator && r.label);
      assert.equal(r.disclosure !== null, r.layerKey === "modern");
    }
    assert.ok(out.notes.length >= 1);
  }
});

test("the modern rendering disclosure comes from research/sources.md", () => {
  assert.match(MODERN_DISCLOSURE, /Nov 6, 2026/);
  assert.match(MODERN_DISCLOSURE, /Bridgett50\/sovereign-library-shelf/);
  assert.match(MODERN_DISCLOSURE, /Dec 2, 2026/);
});

test("unknown passage gives the ghost message and no records", () => {
  const out = getProvenance(tablet, allow, 16);
  assert.equal(out.message, UNKNOWN_PASSAGE_MESSAGE);
  assert.equal(UNKNOWN_PASSAGE_MESSAGE, "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15.");
  assert.deepEqual([out.records, out.notes], [[], []]);
});

test("passage 6 carries the telesmi/perfectionis Translation note with both sources resolved", () => {
  const note = getProvenance(tablet, allow, 6).notes.find((n) => n.kind === "Translation note");
  assert.match(note.text, /telesmi/);
  assert.deepEqual(note.sources.map((s) => s.id), ["petreius-1541", "newton-keynes-28"]);
});

test("the two seeded images carry their credit, rights and extra caption sentences", () => {
  const [petreius, khunrath] = getCredits(tablet, allow);
  assert.equal(petreius.credit, "Wikimedia Commons, marked Public domain, source e-rara (the Commons page does not name the holding library)");
  assert.equal(petreius.rightsStatus, "Public domain");
  assert.equal(petreius.role, "source-page");
  assert.match(petreius.extraCaption, /signature "Z" and the catchword "Hortula="/);
  assert.match(petreius.extraCaption, /stops at the end of the tablet/);
  assert.doesNotMatch(petreius.extraCaption, /does not use|do not claim|label as/i, "no builder notes in reader-facing captions");
  assert.equal(petreius.source.id, "petreius-1541");
  assert.equal(petreius.source.whereVerified, allow.sources[0].whereVerified);
  assert.match(khunrath.credit, /Typ 620\.09\.482, Houghton Library, Harvard University/);
  assert.equal(khunrath.rightsStatus, "Public domain in the United States (per Houghton Library, via Wikimedia Commons)");
  assert.equal(khunrath.role, "context");
  assert.match(khunrath.extraCaption, /^Context image only\./);
  assert.match(khunrath.extraCaption, /Houghton Library/);
  assert.equal(khunrath.source.id, "khunrath-1609");
});
