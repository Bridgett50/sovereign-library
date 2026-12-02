// lumina-guide: engine properties (seeded, zero-dependency) and example tests.
import test from "node:test";
import assert from "node:assert/strict";
import {
  LABEL, OPENING_LINES, GHOST_ERRORS, NONE_RECORDED, ABOUT_TEXT, TRUTH_NOTES,
  explain, explore, compareLayers, comparePassages, factVsSpeculation, aboutDisclosure,
  pickOpeningLine, resolveMode, isAllowed, truthNotePassages,
} from "../src/lumina/lumina.mjs";
import { COMPARE_LAYERS } from "../src/projector/projector-state.mjs";
import { genAllowList, genTablet, SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat, makeRng } from "./fixtures/repeat.mjs";
import { readRepoFile } from "./fixtures/repo.mjs";

const ERROR_TYPES = Object.keys(GHOST_ERRORS);
const LABELS = Object.values(LABEL);
const MODES = ["everyday", "deep"];

// Make every text unique so "this text came from that field" checks cannot collide.
function uniqueTexts(tablet) {
  let i = 0;
  for (const p of tablet.passages) {
    for (const [k, layer] of Object.entries(p.layers)) layer.text = `layer-${p.number}-${k}-${i++}`;
    p.plainSense = { text: `plain-${p.number}-${i++}`, sourceId: "original-2026", locator: "this project, 2026" };
    for (const n of p.notes) n.text = `note-${p.number}-${n.id}-${i++}`;
  }
  return tablet;
}

function fixture(rng) {
  const tablet = uniqueTexts(genTablet(rng));
  return { tablet, allowList: genAllowList(rng), p: rng.pick(tablet.passages) };
}

const fieldTexts = (p) => [
  ...Object.values(p.layers).map((l) => l.text),
  p.plainSense.text,
  ...p.notes.map((n) => n.text),
];
const noteTexts = (p, kind) => p.notes.filter((n) => n.kind === kind).map((n) => n.text);
const isError = (r) => ERROR_TYPES.includes(r.type);

// ---------- Property 1: determinism, plain-object shape ----------

test("Feature: lumina-guide, Property 1: the same arguments give deep-equal Responses (plain objects)", () => {
  repeat(150, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    const mode = rng.pick(MODES);
    const other = rng.pick(tablet.passages);
    const calls = [
      () => explain(tablet, allowList, p.number, { mode }),
      () => explore(tablet, allowList, p.number, { mode }),
      () => factVsSpeculation(tablet, allowList, p.number, { mode }),
      () => compareLayers(tablet, allowList, p.number, "latin1541", "modern", { mode }),
      () => comparePassages(tablet, allowList, p.number, other.number, "modern", { mode }),
      () => explain(tablet, allowList, 99, { mode }),
    ];
    for (const call of calls) {
      const a = call();
      assert.deepEqual(a, call());
      assert.equal(typeof a, "object");
      assert.notEqual(a, null);
      assert.deepEqual(JSON.parse(JSON.stringify(a)), a, "no functions, DOM nodes or undefined fields");
    }
  });
});

// ---------- Property 2: grounding ----------

test("Feature: lumina-guide, Property 2: every Statement text is a field of the data (or a fixed none-recorded line)", () => {
  repeat(150, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    const other = rng.pick(tablet.passages);
    const mode = rng.pick(MODES);
    const known = new Set([...fieldTexts(p), ...fieldTexts(other), ...Object.values(NONE_RECORDED)]);
    const responses = [
      explain(tablet, allowList, p.number, { mode }),
      explore(tablet, allowList, p.number, { mode }),
      factVsSpeculation(tablet, allowList, p.number, { mode }),
      compareLayers(tablet, allowList, p.number, rng.pick(COMPARE_LAYERS.slice(0, 2)), "modern", { mode }),
      comparePassages(tablet, allowList, p.number, other.number === p.number ? p.number : other.number, "newtonEnglish", { mode }),
    ];
    for (const r of responses) {
      if (isError(r)) continue;
      for (const s of r.statements) assert.ok(known.has(s.text), `${r.type}: ungrounded text ${s.text}`);
    }
  });
});

// ---------- Property 3: allow-list ----------

test("Feature: lumina-guide, Property 3: removing an id from the allow-list blocks every Statement that needs it", () => {
  repeat(150, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    const removed = rng.pick(SOURCE_IDS);
    const trimmed = { ...allowList, sources: allowList.sources.filter((s) => s.id !== removed) };
    const r = explain(tablet, trimmed, p.number, { mode: "deep" });
    // Deep explain uses all four layers and the plain sense: every id except khunrath.
    const needed = removed !== "khunrath-1609";
    if (needed) assert.equal(r.type, "blockedSourceError");
    else assert.equal(r.type, "explain");
    for (const call of [explain, explore, factVsSpeculation]) {
      const out = call(tablet, trimmed, p.number, { mode: "deep" });
      if (!isError(out)) for (const s of out.statements) assert.ok(isAllowed(s.sourceIds, trimmed));
    }
  });
});

test("blockedSourceError carries the fixed ghost text, no opening line and one unlabelled statement", () => {
  const r = explain({ passages: [] }, { sources: [] }, 1);
  assert.equal(r.type, "unknownPassageError");
  const tablet = { passages: [{ number: 1, layers: { modern: { text: "m", sourceId: "bad-id", locator: "x" } }, notes: [] }] };
  const b = explain(tablet, { sources: [{ id: "original-2026" }] }, 1);
  assert.equal(b.type, "blockedSourceError");
  assert.equal(b.statements.length, 1);
  assert.equal(b.statements[0].text, GHOST_ERRORS.blockedSourceError);
  assert.equal(b.statements[0].label, null);
  assert.equal("openingLine" in b, false);
});

// ---------- Property 4: label invariant ----------

test("Feature: lumina-guide, Property 4: every content Statement has exactly one valid label; malformed fields never appear", () => {
  repeat(150, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    const bad = [
      { id: "bad-kind", kind: "Rumor", text: "BAD-KIND", sourceIds: ["original-2026"] },
      { id: "bad-text", kind: "Documented", text: "", sourceIds: ["original-2026"] },
      { id: "bad-src", kind: "Interpretation", text: "BAD-SRC" },
      { id: "bad-src2", kind: "Translation note", text: "BAD-SRC2", sourceIds: [] },
    ];
    p.notes.push(...bad);
    const mode = rng.pick(MODES);
    const other = rng.pick(tablet.passages);
    for (const r of [
      explain(tablet, allowList, p.number, { mode }),
      explore(tablet, allowList, p.number, { mode }),
      factVsSpeculation(tablet, allowList, p.number, { mode }),
      compareLayers(tablet, allowList, p.number, "latin1541", "newtonEnglish", { mode }),
      comparePassages(tablet, allowList, p.number, other.number, "modern", { mode }),
    ]) {
      if (isError(r)) continue;
      for (const s of r.statements) {
        assert.ok(LABELS.includes(s.label), s.label);
        assert.ok(!/^BAD-/.test(s.text));
        assert.ok(s.text.trim() !== "");
      }
    }
  });
});

// ---------- Property 5: explore ----------

test("Feature: lumina-guide, Property 5: Explore returns one Interpretation per recorded interpretation, or one Documented none-recorded line", () => {
  repeat(150, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    if (rng.bool(0.3)) p.notes = p.notes.filter((n) => n.kind !== "Interpretation");
    const r = explore(tablet, allowList, p.number, { mode: rng.pick(MODES) });
    const expected = p.notes.filter((n) => n.kind === "Interpretation");
    if (expected.length === 0) {
      assert.equal(r.statements.length, 1);
      assert.equal(r.statements[0].label, LABEL.documented);
      assert.equal(r.statements[0].text, NONE_RECORDED.interpretations);
    } else {
      assert.equal(r.statements.length, expected.length);
      assert.ok(r.statements.every((s) => s.label === LABEL.interpretation));
      assert.deepEqual(r.statements.map((s) => s.text).sort(), expected.map((n) => n.text).sort());
    }
  });
});

// ---------- Property 6: compare ----------

test("Feature: lumina-guide, Property 6: compare includes both layers and every recorded note; passages give one layer each", () => {
  repeat(150, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    const [a, b] = rng.shuffle(COMPARE_LAYERS).slice(0, 2);
    const r = compareLayers(tablet, allowList, p.number, a, b, { mode: rng.pick(MODES) });
    const texts = r.statements.map((s) => s.text);
    assert.ok(texts.includes(p.layers[a].text) && texts.includes(p.layers[b].text));
    for (const t of [...noteTexts(p, "Translation note"), ...noteTexts(p, "Documented")]) assert.ok(texts.includes(t));
    for (const s of r.statements.filter((x) => noteTexts(p, "Translation note").includes(x.text))) assert.equal(s.label, LABEL.translationNote);
    assert.equal(r.type, "compare");

    const others = tablet.passages.filter((q) => q.number !== p.number);
    const q = rng.pick(others);
    const layer = rng.pick(COMPARE_LAYERS);
    const pr = comparePassages(tablet, allowList, p.number, q.number, layer, { mode: "everyday" });
    const layerStatements = pr.statements.filter((s) => s.layerKey);
    assert.equal(layerStatements.length, 2);
    assert.deepEqual(layerStatements.map((s) => s.passage), [p.number, q.number]);
    assert.deepEqual(layerStatements.map((s) => s.text), [p.layers[layer].text, q.layers[layer].text]);
  });
});

test("compare with a missing, repeated or unknown target is the empty-compare ghost; offline wins first", () => {
  const tablet = uniqueTexts(genTablet(makeRng(7)));
  const allowList = { sources: SOURCE_IDS.map((id) => ({ id })) };
  const n = tablet.passages[0].number;
  for (const r of [
    compareLayers(tablet, allowList, n, "modern", undefined),
    compareLayers(tablet, allowList, n, null, "modern"),
    compareLayers(tablet, allowList, n, "modern", "modern"),
    compareLayers(tablet, allowList, n, "modern", "nonsense"),
    comparePassages(tablet, allowList, n, undefined),
    comparePassages(tablet, allowList, n, n),
  ]) {
    assert.equal(r.type, "emptyCompareError");
    assert.equal(r.statements[0].text, GHOST_ERRORS.emptyCompareError);
    assert.equal("openingLine" in r, false);
  }
  assert.equal(compareLayers(tablet, allowList, 99, "modern", "latin1541").type, "unknownPassageError");
  assert.equal(comparePassages(tablet, allowList, n, 99).type, "unknownPassageError");
  assert.equal(compareLayers(tablet, allowList, n, "modern", undefined, { assetUnavailable: true }).type, "offlineAssetError");
});

// ---------- Property 7: fact vs speculation partition ----------

test("Feature: lumina-guide, Property 7: Fact vs Speculation puts every Statement in exactly one of three labelled sections", () => {
  repeat(150, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    if (rng.bool(0.3)) p.notes = p.notes.filter((n) => n.kind !== "Translation note");
    if (rng.bool(0.3)) p.notes = p.notes.filter((n) => n.kind !== "Interpretation");
    const mode = rng.pick(MODES);
    const r = factVsSpeculation(tablet, allowList, p.number, { mode });
    assert.deepEqual(Object.keys(r.sections), ["documented", "translationNote", "interpretation"]);
    const want = { documented: LABEL.documented, translationNote: LABEL.translationNote, interpretation: LABEL.interpretation };
    for (const [key, list] of Object.entries(r.sections)) {
      assert.ok(list.length >= 1, `${key} is never omitted`);
      assert.ok(list.every((s) => s.label === want[key]), key);
    }
    assert.deepEqual(r.statements, Object.values(r.sections).flat());
    const everything = [...explain(tablet, allowList, p.number, { mode }).statements, ...explore(tablet, allowList, p.number, { mode }).statements]
      .filter((s) => !s.placeholder);
    const placed = r.statements.map((s) => s.text);
    for (const s of everything) assert.equal(placed.filter((t) => t === s.text).length, 1, s.text);
    const seen = new Set();
    for (const t of placed) {
      assert.ok(!seen.has(t) || /^No /.test(t), `duplicate ${t}`);
      seen.add(t);
    }
  });
});

// ---------- Property 8: unknown passage ----------

test("Feature: lumina-guide, Property 8: anything but an integer 1-15 present in the data is the unknown-passage ghost", () => {
  repeat(60, (rng) => {
    const { tablet, allowList } = fixture(rng);
    const bad = [0, 16, -1, 100, 1.5, NaN, Infinity, "3", "", null, undefined, {}, [], true, rng.int(16, 10000), -rng.int(1, 10000)];
    for (const n of bad) {
      for (const r of [
        explain(tablet, allowList, n), explore(tablet, allowList, n), factVsSpeculation(tablet, allowList, n),
        compareLayers(tablet, allowList, n, "modern", "latin1541"),
      ]) {
        assert.equal(r.type, "unknownPassageError");
        assert.equal(r.statements.length, 1);
        assert.equal(r.statements[0].text, GHOST_ERRORS.unknownPassageError);
        assert.equal("openingLine" in r, false);
      }
    }
    const missing = [1, 2, ...Array(13).keys()].find((n) => n >= 1 && !tablet.passages.some((p) => p.number === n));
    if (missing) assert.equal(explain(tablet, allowList, missing).type, "unknownPassageError");
  });
});

// ---------- Property 9: opening line ----------

test("Feature: lumina-guide, Property 9: content Responses have one fixed, deterministic opening line; ghosts have none", () => {
  repeat(100, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    const other = rng.pick(tablet.passages);
    for (const r of [
      explain(tablet, allowList, p.number), explore(tablet, allowList, p.number), factVsSpeculation(tablet, allowList, p.number),
      compareLayers(tablet, allowList, p.number, "modern", "latin1541"),
      comparePassages(tablet, allowList, p.number, other.number === p.number ? 99 : other.number),
    ]) {
      if (isError(r)) {
        assert.equal("openingLine" in r, false);
        continue;
      }
      assert.ok(OPENING_LINES.includes(r.openingLine));
      assert.equal(typeof r.intro, "string");
      assert.equal(pickOpeningLine(r.type, r.passage), r.openingLine);
    }
    for (const r of [explain(tablet, allowList, 0), explain(tablet, allowList, p.number, { assetUnavailable: true })]) {
      assert.equal("openingLine" in r, false);
    }
  });
  assert.equal(new Set(OPENING_LINES).size, OPENING_LINES.length);
});

// ---------- Property 10: modes ----------

test("Feature: lumina-guide, Property 10: any mode other than deep behaves as everyday; deep adds the Latin witnesses and citations", () => {
  repeat(100, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    const garbage = rng.pick([undefined, null, 7, "", "Deep", "deepStudy", {}, "everyday", "x" + rng.int(1, 99)]);
    assert.equal(resolveMode(garbage), "everyday");
    for (const call of [explain, explore, factVsSpeculation]) {
      const a = call(tablet, allowList, p.number, { mode: garbage });
      const b = call(tablet, allowList, p.number, { mode: "everyday" });
      assert.deepEqual({ ...a, mode: 0 }, { ...b, mode: 0 });
      assert.ok(a.statements.every((s) => s.layerKey !== "latin1541" && s.layerKey !== "newtonLatin" && !s.citations));
    }
    const deep = explain(tablet, allowList, p.number, { mode: "deep" });
    const keys = deep.statements.map((s) => s.layerKey);
    assert.ok(keys.includes("latin1541") && keys.includes("newtonLatin"));
    assert.equal(deep.statements.find((s) => s.layerKey === "latin1541").text, p.layers.latin1541.text);
    assert.ok(deep.statements.every((s) => Array.isArray(s.citations) && s.citations.length === s.sourceIds.length));
    assert.equal(explain(tablet, allowList, p.number).mode, "everyday");
    assert.equal(deep.mode, "deep");
  });
});

// ---------- examples ----------

test("the four ghost errors use the exact words from lumina-voice.md", () => {
  const voice = readRepoFile(".kiro/steering/lumina-voice.md");
  const unknown = "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15.";
  const blocked = "I'm a ghost, not a pirate. That source isn't on the allow-list.";
  const empty = "Comparing a scroll to nothing is very zen, but pick two passages first.";
  const offline = "The candle flickered and a page didn't load. Refresh and I'll relight it.";
  for (const t of [unknown, blocked, empty, offline]) assert.ok(voice.includes(t), t);
  assert.deepEqual(GHOST_ERRORS, { unknownPassageError: unknown, blockedSourceError: blocked, emptyCompareError: empty, offlineAssetError: offline });
  const r = explain({ passages: [] }, { sources: [] }, 4, { assetUnavailable: true });
  assert.deepEqual(r, { type: "offlineAssetError", statements: [{ text: offline, label: null, ghost: true }] });
});

test("About states that LUMINA is a deterministic mock guide, and needs no passage", () => {
  assert.deepEqual(aboutDisclosure(), { text: ABOUT_TEXT });
  assert.match(ABOUT_TEXT, /mock guide/);
  assert.match(ABOUT_TEXT, /no network/);
  assert.match(ABOUT_TEXT, /no real language model/);
  assert.doesNotMatch(ABOUT_TEXT, /consci|divine|authorit/i);
});

test("Modern rendering statements carry the exact required label text", () => {
  repeat(30, (rng) => {
    const { tablet, allowList, p } = fixture(rng);
    const s = explain(tablet, allowList, p.number).statements.find((x) => x.layerKey === "modern");
    assert.equal(s.origin, "Modern rendering (original to this project)");
    assert.equal(s.label, LABEL.documented);
    assert.equal(s.text, p.layers.modern.text);
  });
});

test("the engine source is pure: no DOM, network, environment, clock, randomness or package imports", () => {
  const src = readRepoFile("src/lumina/lumina.mjs");
  for (const re of [/\bdocument\b/, /\bwindow\b/, /\bfetch\s*\(/, /XMLHttpRequest/, /process\.env/, /\bMath\.random\b/, /\bDate\b/, /innerHTML/, /\beval\s*\(/, /new Function/, /\bnavigator\b/, /localStorage/]) {
    assert.doesNotMatch(src.replace(/\/\/.*$/gm, ""), re, String(re));
  }
  for (const [, spec] of src.matchAll(/^import .* from "([^"]+)"/gm)) assert.match(spec, /^\.\.?\//, `bare import ${spec}`);
});

test("the unknown-mode default and the truth-note table are frozen", () => {
  assert.ok(Object.isFrozen(TRUTH_NOTES) && Object.isFrozen(OPENING_LINES) && Object.isFrozen(GHOST_ERRORS));
  assert.deepEqual(Object.keys(TRUTH_NOTES), ["2", "3"]);
  assert.deepEqual(truthNotePassages({ passages: [] }, { sources: [] }), []);
});
