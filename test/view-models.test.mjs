import test from "node:test";
import assert from "node:assert/strict";
import * as vm from "../src/projector/view-models.mjs";
import { createProjectorState } from "../src/projector/projector-state.mjs";
import { UNKNOWN_PASSAGE, EMPTY_COMPARE } from "../src/shared/ghost-messages.mjs";
import { realAllowList, realTablet } from "./fixtures/repo.mjs";

const allow = realAllowList();
const real = realTablet();

// Small fixture: two passages in the canonical tablet.json shape.
const fixture = {
  version: 1,
  passages: [
    {
      number: 1,
      layers: {
        latin1541: { text: "L1", sourceId: "petreius-1541", locator: "p. 363" },
        newtonNote: { text: "NE1", sourceId: "newton-keynes-28", locator: "f. 2r", link: "https://newton.dlib.indiana.edu/text/ALCH00017/normalized#f2r" },
        modern: { text: "M1", sourceId: "original-2026", locator: "this project, 2026" },
      },
      plainSense: { text: "P1", sourceId: "original-2026", locator: "this project, 2026" },
      notes: [
        { id: "p1-tn-1", kind: "Translation note", text: "T1", sourceIds: ["petreius-1541", "newton-keynes-28"] },
        { id: "p1-interp-passage", kind: "Interpretation", text: "I1", sourceIds: ["original-2026"] },
        { id: "p1-interp-alch", kind: "Interpretation", text: "Alch", sourceIds: ["original-2026"] },
        { id: "p1-interp-psych", kind: "Interpretation", text: "Psych", sourceIds: ["original-2026"], isModernReading: true },
      ],
      sourceRegion: { imageId: "petreius-page-363", sourceId: "petreius-1541", approximate: true, xPct: 1, yPct: 2, widthPct: 3, heightPct: 4 },
    },
    {
      number: 2,
      layers: {
        latin1541: { text: "L2", sourceId: "petreius-1541", locator: "p. 363" },
        newtonNote: { text: "NE2", sourceId: "newton-keynes-28", locator: "f. 2r", link: "https://newton.dlib.indiana.edu/text/ALCH00017/normalized#f2r" },
        modern: { text: "M2", sourceId: "original-2026", locator: "this project, 2026" },
      },
      notes: [{ id: "p2-doc-9", kind: "Documented", text: "D2", sourceIds: ["newton-keynes-28"] }],
    },
  ],
  images: real.images,
};

function stateAt(n, steps) {
  const p = createProjectorState();
  p.select(n);
  steps(p);
  return p.getState();
}

test("scrollViewModel: three aligned layers per passage; the Newton note carries its link", () => {
  const m = vm.scrollViewModel(fixture);
  assert.deepEqual(m.columns.map((c) => c.key), ["latin1541", "newtonNote", "modern"]);
  assert.deepEqual(m.passages.map((p) => p.cells.map((c) => c.text)), [["L1", "NE1", "M1"], ["L2", "NE2", "M2"]]);
  assert.ok(m.passages.every((p) => !("witness" in p)), "no second Newton transcription layer is built");
  assert.deepEqual(m.passages[0].cells.map((c) => c.link), [null, "https://newton.dlib.indiana.edu/text/ALCH00017/normalized#f2r", null]);
  assert.equal(m.columns.find((c) => c.key === "newtonNote").label, "Newton's manuscript, in our words");

  const r = vm.scrollViewModel(real);
  assert.equal(r.passages.length, 15);
  r.passages.forEach((p, i) => {
    assert.equal(p.number, i + 1);
    assert.deepEqual(p.cells.map((c) => c.key), ["latin1541", "newtonNote", "modern"]);
    assert.ok(p.cells.every((c) => c.text.length > 0));
  });
  assert.deepEqual(r.passages.map((p) => p.numeral).slice(0, 5), ["I", "II", "III", "IV", "V"]);
  assert.equal(r.passages[13].numeral, "XIV");
});

test("the modern layer always carries the exact project label", () => {
  assert.equal(vm.MODERN_LABEL, "Modern rendering (original to this project)");
  const m = vm.scrollViewModel(real);
  assert.ok(m.passages.every((p) => p.cells.find((c) => c.key === "modern").label === vm.MODERN_LABEL));
  assert.equal(m.columns.find((c) => c.key === "modern").label, vm.MODERN_LABEL);
});

test("hologramViewModel: null until revealed, then the three primary layers and the plain sense", () => {
  assert.equal(vm.hologramViewModel(fixture, stateAt(1, () => {})), null);
  const h = vm.hologramViewModel(fixture, stateAt(1, (p) => p.reveal()));
  assert.deepEqual(h.layers.map((l) => [l.key, l.text]), [["latin1541", "L1"], ["newtonNote", "NE1"], ["modern", "M1"]]);
  assert.deepEqual(h.plainSense, { label: "Plain sense (original to this project)", text: "P1", sourceId: "original-2026" });
  assert.equal(h.zoom.scale, 1);
  const deep = vm.hologramViewModel(fixture, stateAt(1, (p) => p.reveal()), "deep");
  assert.deepEqual(deep.layers.map((l) => l.key), ["latin1541", "newtonNote", "modern"]);
  assert.equal(vm.hologramViewModel(fixture, stateAt(2, (p) => p.reveal())).plainSense, null);
});

test("examineViewModel: provenance, labelled notes, approximate region, passage Interpretation", () => {
  const x = vm.examineViewModel(fixture, allow, stateAt(1, (p) => p.examine()));
  assert.deepEqual(x.layers.map((l) => l.provenance.sourceId), ["petreius-1541", "newton-keynes-28", "original-2026"]);
  assert.ok(x.layers.every((l) => l.provenance.rights.length > 0 && l.provenance.locator.length > 0));
  assert.deepEqual(x.notes.map((n) => [n.label, n.text]), [["Translation note", "T1"]]);
  assert.deepEqual(x.interpretation, { label: "Interpretation", text: "I1" });
  assert.equal(x.sourceRegion.approximate, true);
  assert.match(x.sourceRegion.label, /^Approximate/);
  assert.equal(x.sourceImage.imageId, "petreius-page-363");
  assert.ok(x.sourceImage.credit && x.sourceImage.rightsStatus);
  assert.deepEqual(x.tabletInterpretations, [], "everyday mode hides the tablet-wide readings");

  const two = vm.examineViewModel(fixture, allow, stateAt(2, (p) => p.examine()));
  assert.equal(two.interpretation, null, "no Interpretation entry when the passage has none");
  assert.deepEqual(two.notes.map((n) => n.label), ["Documented"]);
  assert.equal(two.sourceRegion, null);
  assert.equal(two.sourceImage, null);

  assert.equal(vm.examineViewModel(fixture, allow, stateAt(1, (p) => p.reveal())), null);
});

test("examine on the real data: every passage has its own Interpretation and an approximate region", () => {
  for (let n = 1; n <= 15; n++) {
    const x = vm.examineViewModel(real, allow, stateAt(n, (p) => p.examine()));
    assert.equal(x.interpretation.label, "Interpretation");
    assert.equal(x.sourceRegion.approximate, true);
    assert.ok(x.plainSense.text.length > 0);
    assert.ok(x.notes.every((note) => note.label === "Translation note" || note.label === "Documented"));
  }
});

test("modeViewModel: everyday hides the full citations, deep study shows them", () => {
  const e = vm.modeViewModel("everyday");
  assert.deepEqual([e.showFullCitations, e.layerKeys.includes("newtonLatin")], [false, false]);
  const d = vm.modeViewModel("deep");
  assert.deepEqual([d.showFullCitations, d.layerKeys], [true, ["latin1541", "newtonNote", "modern"]]);
  assert.equal(vm.modeViewModel("anything else").mode, "everyday");

  const x = vm.examineViewModel(fixture, allow, stateAt(1, (p) => p.examine()), "deep");
  assert.equal(x.showFullProvenance, true);
  assert.deepEqual(x.tabletInterpretations.map((i) => [i.label, i.text, i.modernReading]), [["Interpretation", "Alch", false], ["Interpretation", "Psych", true]]);
});

test("compareViewModel: both targets with provenance, in canonical order", () => {
  const p = createProjectorState();
  p.select(1);
  p.compare({ mode: "layers", passage: 1, layerA: "modern", layerB: "latin1541" });
  const c = vm.compareViewModel(fixture, allow, p.getState());
  assert.deepEqual(c.targets.map((t) => [t.layer, t.text, t.provenance.sourceId]), [["latin1541", "L1", "petreius-1541"], ["modern", "M1", "original-2026"]]);
  assert.deepEqual(c.notes.map((n) => n.text), ["T1"]);

  p.compare({ mode: "passages", layer: "newtonNote", passageA: 2, passageB: 1 });
  const c2 = vm.compareViewModel(fixture, allow, p.getState());
  assert.deepEqual(c2.targets.map((t) => [t.passage, t.text]), [[1, "NE1"], [2, "NE2"]]);
  assert.ok(c2.targets.every((t) => t.provenance.rights.length > 0));
  assert.equal(vm.compareViewModel(fixture, allow, createProjectorState().getState()), null);
});

test("creditsViewModel: every referenced source, including khunrath-1609, plus every image", () => {
  const c = vm.creditsViewModel(real, allow);
  assert.deepEqual(c.sources.map((s) => s.id), ["petreius-1541", "newton-keynes-28", "khunrath-1609", "original-2026", "concept-art-chatgpt-2026"]);
  assert.ok(c.sources.every((s) => s.what && s.rights && s.whereVerified));
  assert.deepEqual(c.sources.find((s) => s.id === "khunrath-1609").usedFor, ["image"]);
  assert.deepEqual(c.sources.find((s) => s.id === "concept-art-chatgpt-2026").usedFor, ["image"]);
  const k = c.images.find((i) => i.source.id === "khunrath-1609");
  assert.ok(k.credit && k.rightsStatus);
  assert.equal(c.images.length, real.images.length);
});

test("status messages reuse LUMINA's fixed ghost wording", () => {
  assert.equal(vm.statusMessage(createProjectorState().select(16)), UNKNOWN_PASSAGE);
  assert.equal(vm.statusMessage(createProjectorState().compare({})), EMPTY_COMPARE);
  assert.equal(vm.statusMessage(createProjectorState().getState()), null);
});

test("view models are pure: inputs are not mutated", () => {
  const before = JSON.stringify(fixture);
  const s = stateAt(1, (p) => p.examine());
  vm.scrollViewModel(fixture, "deep");
  vm.examineViewModel(fixture, allow, s, "deep").layers[0].text = "changed";
  vm.creditsViewModel(fixture, allow);
  assert.equal(JSON.stringify(fixture), before);
});
