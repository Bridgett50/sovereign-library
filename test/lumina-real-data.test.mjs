// lumina-guide: the engine against the real data/tablet.json, and the two featured truth notes.
import test from "node:test";
import assert from "node:assert/strict";
import { LABEL, TRUTH_NOTES, explain, explore, factVsSpeculation, compareLayers, comparePassages, truthNotePassages, isAllowed } from "../src/lumina/lumina.mjs";
import { COMPARE_LAYERS } from "../src/projector/projector-state.mjs";
import { realTablet, realAllowList, readRepoFile } from "./fixtures/repo.mjs";

const tablet = realTablet();
const allowList = realAllowList();
const numbers = tablet.passages.map((p) => p.number);
const passage = (n) => tablet.passages.find((p) => p.number === n);
const LABELS = Object.values(LABEL);

test("all 15 passages answer every action in both modes with labelled, allow-listed Statements", () => {
  assert.equal(numbers.length, 15);
  for (const n of numbers) {
    for (const mode of ["everyday", "deep"]) {
      for (const r of [
        explain(tablet, allowList, n, { mode }),
        explore(tablet, allowList, n, { mode }),
        factVsSpeculation(tablet, allowList, n, { mode }),
        compareLayers(tablet, allowList, n, "latin1541", "newtonEnglish", { mode }),
        comparePassages(tablet, allowList, n, n === 15 ? 1 : n + 1, "modern", { mode }),
      ]) {
        assert.notEqual(r.type.endsWith("Error"), true, `${r.type} for ${n} ${mode}`);
        assert.ok(r.openingLine && r.intro);
        assert.ok(r.statements.length > 0);
        for (const s of r.statements) {
          assert.ok(LABELS.includes(s.label), `${n}: ${s.label}`);
          assert.ok(isAllowed(s.sourceIds, allowList));
        }
      }
    }
  }
});

test("everyday answers carry no Latin layer text; deep study adds both Latin witnesses and citations", () => {
  for (const n of numbers) {
    const p = passage(n);
    const everyday = explain(tablet, allowList, n);
    assert.ok(everyday.statements.every((s) => !["latin1541", "newtonLatin"].includes(s.layerKey)));
    assert.ok(everyday.statements.every((s) => !s.text.includes(p.layers.latin1541.text) && !s.text.includes(p.layers.newtonLatin.text)));
    const deep = explain(tablet, allowList, n, { mode: "deep" });
    assert.equal(deep.statements.find((s) => s.layerKey === "latin1541").text, p.layers.latin1541.text);
    assert.equal(deep.statements.find((s) => s.layerKey === "newtonLatin").text, p.layers.newtonLatin.text);
    assert.equal(deep.statements.find((s) => s.layerKey === "newtonEnglish").text, p.layers.newtonEnglish.text, "Newton's wording is untouched");
    assert.ok(deep.statements.every((s) => s.citations.length > 0 && s.citations[0].what));
  }
});

test("Explain uses the modern rendering (Documented, labelled as ours) and our plain sense (an Interpretation)", () => {
  for (const n of numbers) {
    const p = passage(n);
    const [modern, plain] = explain(tablet, allowList, n).statements;
    assert.equal(modern.text, p.layers.modern.text);
    assert.equal(modern.origin, "Modern rendering (original to this project)");
    assert.equal(modern.label, LABEL.documented);
    assert.equal(plain.text, p.plainSense.text);
    assert.equal(plain.label, LABEL.interpretation);
    assert.equal(plain.origin, "Plain sense (original to this project)");
  }
});

test("Explore returns every recorded interpretation, the passage's own first, modern readings flagged", () => {
  for (const n of numbers) {
    const p = passage(n);
    const r = explore(tablet, allowList, n);
    const recorded = p.notes.filter((x) => x.kind === "Interpretation");
    assert.equal(r.statements.length, recorded.length);
    assert.ok(r.statements.every((s) => s.label === LABEL.interpretation));
    assert.equal(r.statements[0].text, recorded.find((x) => x.id === `p${n}-interp-passage`).text);
    assert.equal(r.statements.filter((s) => s.modernReading).length, recorded.filter((x) => x.isModernReading).length);
  }
});

// ---------- the two truth notes (the demo moment) ----------

test("only passages 2 and 3 carry a truth note, and LUMINA offers them as starting points", () => {
  assert.deepEqual(truthNotePassages(tablet, allowList).map((x) => x.number), [2, 3]);
  for (const n of numbers) {
    const truth = explain(tablet, allowList, n, { mode: "deep" }).statements.filter((s) => s.truth);
    assert.equal(truth.length, TRUTH_NOTES[n] ? 1 : 0, `passage ${n}`);
  }
});

test("passage 3: both Latin witnesses read meditatione, Newton's English says mediation (Documented, with sources)", () => {
  const p = passage(3);
  const note = p.notes.find((x) => x.id === "p3-tn-2");
  assert.match(note.text, /both Latin witnesses read meditatione/);
  assert.match(note.text, /mediation of one/);

  for (const mode of ["everyday", "deep"]) {
    const t = explain(tablet, allowList, 3, { mode }).statements.find((s) => s.truth);
    assert.equal(t.label, LABEL.documented);
    assert.deepEqual(t.sourceIds, ["petreius-1541", "newton-keynes-28"]);
    assert.match(t.detail, /Both Latin witnesses read “meditatione”/);
    assert.match(t.detail, /“by the mediation of one”/);
    assert.match(t.detail, /“et consilio”/);
    assert.match(t.detail, /is not documented/);
    assert.equal(t.alsoKind, LABEL.translationNote);
    for (const e of t.evidence) assert.ok(p.layers[e.layerKey].text.includes(e.quote), `${e.layerKey}: ${e.quote}`);
  }
  const deep = explain(tablet, allowList, 3, { mode: "deep" }).statements.find((s) => s.truth);
  assert.deepEqual(deep.evidence.map((e) => [e.layerKey, e.quote, e.locator]), [
    ["latin1541", "meditatione unius", "p. 363"],
    ["newtonLatin", "meditatione et consilio unius", "f. 6r"],
    ["newtonEnglish", "by the mediation of one", "f. 2r–v"],
  ]);
  const everyday = explain(tablet, allowList, 3).statements.find((s) => s.truth);
  assert.deepEqual(everyday.evidence.map((e) => e.layerKey), ["newtonEnglish"], "Latin lines are deep-study only");
  assert.ok(deep.citations.length === 2);
});

test("passage 2: 'As above, so below' is in neither witness; the text says what is below is LIKE what is above", () => {
  const p = passage(2);
  const note = p.notes.find((x) => x.id === "p2-doc-9");
  assert.equal(note.kind, "Documented");
  assert.match(note.text, /does not occur in either witness/);
  for (const key of ["latin1541", "newtonLatin", "newtonEnglish", "modern"]) {
    assert.doesNotMatch(p.layers[key].text, /as above,? so below/i, key);
  }
  const t = explain(tablet, allowList, 2, { mode: "deep" }).statements.find((s) => s.truth);
  assert.equal(t.label, LABEL.documented);
  assert.equal(t.alsoKind, null);
  assert.deepEqual(t.sourceIds, ["petreius-1541", "newton-keynes-28"]);
  assert.match(t.headline, /“As above, so below”/);
  assert.match(t.detail, /what is below is like what is above/);
  assert.deepEqual(t.evidence.map((e) => e.quote), [
    "Quod est inferius, est sicut quod est superius",
    "Quod est inferius est sicut id quod est superius",
    "That which is below is like that which is above",
  ]);
});

test("Fact vs Speculation surfaces each truth note first in the Documented section, once", () => {
  for (const n of [2, 3]) {
    for (const mode of ["everyday", "deep"]) {
      const r = factVsSpeculation(tablet, allowList, n, { mode });
      assert.equal(r.sections.documented[0].truth, true, `passage ${n} ${mode}`);
      assert.equal(r.sections.documented[0].label, LABEL.documented);
      assert.equal(r.statements.filter((s) => s.truth).length, 1);
      assert.ok(r.sections.translationNote.every((s) => !s.truth));
    }
  }
  const p3 = factVsSpeculation(tablet, allowList, 3);
  assert.ok(p3.sections.translationNote.some((s) => /adaptione/.test(s.text)), "the other passage-3 translation note stays in its own section");
  const p1 = factVsSpeculation(tablet, allowList, 1);
  assert.equal(p1.sections.documented.some((s) => s.truth), false);
});

test("Compare for passages 2 and 3 carries the truth note along; it never alters Newton's text", () => {
  for (const n of [2, 3]) {
    const r = compareLayers(tablet, allowList, n, "latin1541", "newtonEnglish", { mode: "deep" });
    assert.equal(r.statements.filter((s) => s.truth).length, 1);
    assert.equal(r.statements.find((s) => s.layerKey === "newtonEnglish").text, passage(n).layers.newtonEnglish.text);
  }
  assert.equal(COMPARE_LAYERS.length, 4);
});

test("a truth note disappears when its note is missing from the data (nothing outlives the data)", () => {
  const copy = structuredClone(tablet);
  copy.passages.find((p) => p.number === 3).notes = copy.passages.find((p) => p.number === 3).notes.filter((n) => n.id !== "p3-tn-2");
  assert.deepEqual(truthNotePassages(copy, allowList).map((x) => x.number), [2]);
  assert.equal(explain(copy, allowList, 3).statements.some((s) => s.truth), false);
});

test("the truth-note wording matches research/sources.md", () => {
  const sources = readRepoFile("research/sources.md");
  assert.match(sources, /Passage 3: both Latin witnesses read \*\*meditatione\*\*/);
  assert.match(sources, /Newton's English says "by the\s+\*\*mediation\*\* of one"/);
  assert.match(sources, /Newton's Latin adds "et consilio"/);
  assert.match(sources, /NOT documented here; do not claim it/);
  assert.match(sources, /"As above, so below"/);
});
