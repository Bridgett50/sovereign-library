// cite-and-link Requirements 4, 5.3, 5.4, 7.1: the pure Citation_Model, over all 15 passages and both Styles.
import test from "node:test";
import assert from "node:assert/strict";
import { buildCitation, CITATION_STYLES, TEMPLATE_TOKENS, SOURCE_CONSTANTS } from "../src/provenance/citation-model.mjs";
import { getProvenance } from "../src/provenance/provenance-model.mjs";
import { createModeStore } from "../src/projector/mode-store.mjs";
import { UNKNOWN_PASSAGE } from "../src/shared/ghost-messages.mjs";
import { readRepoFile, realAllowList, realTablet } from "./fixtures/repo.mjs";

const tabletData = realTablet();
const allowList = realAllowList();
const BASE = "https://example.org/library/index.html?lang=en";
const link = (n) => `${BASE}#passage-${n}`;
const ctxFor = (n) => ({ tabletData, allowList, deepLink: link(n) });
const PASSAGES = Array.from({ length: 15 }, (_, i) => i + 1);
const ORDER = ["latin1541", "newtonEnglish", "newtonLatin", "modern"];
const PROJECT_FIELDS = ["The Sovereign Library: First Working Shelf", "Loving Grace Technologies", "2026"];
const NEWTON_URL = allowList.sources.find((s) => s.id === "newton-keynes-28").whereVerified;
const NEWTON_WHAT = allowList.sources.find((s) => s.id === "newton-keynes-28").what;
const sourcesMd = readRepoFile("research/sources.md");

const each = (fn) => {
  for (const n of PASSAGES) for (const style of CITATION_STYLES) fn(n, style, buildCitation(n, style, ctxFor(n)));
};
const entry = (result, key) => result.lines.find((l) => l.layerKey === key).text;
const locators = (n) => Object.fromEntries(getProvenance(tabletData, allowList, n).records.map((r) => [r.layerKey, r.locator]));

test("the styles are chicago and mla, and the exported lists are frozen", () => {
  assert.deepEqual([...CITATION_STYLES], ["chicago", "mla"]);
  for (const list of [CITATION_STYLES, TEMPLATE_TOKENS, SOURCE_CONSTANTS]) assert.ok(Object.isFrozen(list));
  assert.equal(SOURCE_CONSTANTS.length, 11);
});

test("Req 4.1: four entries per passage and style, in the canonical order, joined by blank lines", () => {
  each((n, style, r) => {
    assert.equal(r.style, style);
    assert.deepEqual(r.lines.map((l) => l.layerKey), ORDER, `passage ${n} ${style}`);
    assert.equal(r.text, r.lines.map((l) => l.text).join("\n\n"));
    assert.equal(r.message, undefined);
  });
});

test("Req 4.2, 4.3: 1541 Latin cites De Alchemia (Nuremberg: Johannes Petreius, 1541) with its own locator, and no URL", () => {
  each((n, style, r) => {
    const text = entry(r, "latin1541");
    assert.match(text, /De Alchemia \(Nuremberg: Johannes Petreius, 1541\)/, `${n} ${style}`);
    assert.ok(text.includes("Tabula Smaragdina"));
    assert.ok(text.includes(locators(n).latin1541));
    assert.ok(text.includes("p. 363"));
    assert.doesNotMatch(text, /https?:|www\./);
    assert.ok(!text.includes(link(n)));
  });
});

test("Req 4.2, 4.4: both Newton entries carry Keynes MS 28, the transcription credit and the newton-keynes-28 URL", () => {
  each((n, style, r) => {
    for (const [key, label, loc] of [["newtonEnglish", "English translation", "f. 2r–v"], ["newtonLatin", "Latin copy", "f. 6r"]]) {
      const text = entry(r, key);
      const where = `${n} ${style} ${key}`;
      assert.ok(text.includes("Isaac Newton"), where);
      assert.ok(text.includes(label), where);
      assert.ok(text.includes("Keynes MS 28, King's College Library, Cambridge"), where);
      assert.ok(text.includes(locators(n)[key]), where);
      assert.ok(text.includes(loc), where);
      assert.ok(text.includes("The Chymistry of Isaac Newton, ed. William R. Newman, Indiana University, 2010, normalized text"), where);
      assert.ok(text.includes(NEWTON_URL), where);
      assert.equal(text.split(NEWTON_URL).length - 1, 1, where);
    }
    assert.ok(!entry(r, "newtonEnglish").includes("Latin copy"));
    assert.ok(!entry(r, "newtonLatin").includes("English translation"));
  });
});

test("Req 4.5: the modern entry is labelled, names the project, owner and 2026, and ends with the passage deep link", () => {
  each((n, style, r) => {
    const text = entry(r, "modern");
    assert.ok(text.includes("Modern rendering (original to this project)"));
    for (const field of PROJECT_FIELDS) assert.ok(text.includes(field), `${field} in ${n} ${style}`);
    assert.ok(text.endsWith(link(n)), `${n} ${style}`);
    assert.doesNotMatch(text, /accessed/i);
    assert.ok(!text.includes(NEWTON_URL));
  });
});

test("Req 4.6: every non-modern entry ends with the literal `accessed [date]`, and no date is generated", () => {
  each((n, style, r) => {
    for (const key of ["latin1541", "newtonEnglish", "newtonLatin"]) {
      assert.ok(entry(r, key).endsWith("accessed [date]"), `${n} ${style} ${key}`);
      assert.equal(entry(r, key).split("accessed").length - 1, 1);
    }
    const bare = r.text.split(link(n)).join("").split(NEWTON_URL).join("");
    for (const year of bare.match(/\b\d{4}\b/g) ?? []) assert.ok(["1541", "2010", "2026"].includes(year), `year ${year} in ${n} ${style}`);
    assert.doesNotMatch(r.text, /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d/);
  });
});

test("the module source reads no clock, no randomness, no DOM and no network", () => {
  const src = readRepoFile("src/provenance/citation-model.mjs");
  assert.doesNotMatch(src, /\bDate\b|Math\.random|\bdocument\b|\bwindow\b|\bfetch\b|\blocation\b|innerHTML/);
});

test("Req 4.9, 5.3: no Khunrath, Hortulanus, translator or editor words other than ed. William R. Newman", () => {
  each((n, style, r) => {
    assert.doesNotMatch(r.text, /Khunrath|khunrath-1609|Hortulanus/i);
    assert.doesNotMatch(r.text, /trans\.|translator|edited by/i);
    assert.equal(r.text.split("ed. ").length - 1, 2, "ed. appears once per Newton entry");
  });
});

// ---------- the provenance check (Req 5.3, 5.4) ----------

const isWordToken = (t) => /\p{L}/u.test(t);
const PUNCT = TEMPLATE_TOKENS.filter((t) => !isWordToken(t));
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Returns every fragment of `text` that maps to nothing in the closed lists or the data.
function unmappedFragments(text, n) {
  const p = getProvenance(tabletData, allowList, n);
  const protectedValues = [
    ...p.records.map((r) => r.locator).filter((l) => l !== "this project, 2026"),
    NEWTON_URL,
    link(n),
    ...SOURCE_CONSTANTS,
    ...PROJECT_FIELDS,
    ...TEMPLATE_TOKENS.filter(isWordToken),
    ...(NEWTON_WHAT.includes("Isaac Newton") ? ["Isaac Newton"] : []),
  ];
  const unique = [...new Set(protectedValues)].sort((a, b) => b.length - a.length);
  let rest = text;
  unique.forEach((value, i) => {
    rest = rest.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(value)}(?![\\p{L}\\p{N}])`, "gu"), `\u0001${i}\u0001`);
  });
  for (const token of [...PUNCT].sort((a, b) => b.length - a.length)) rest = rest.split(token).join("\n");
  return rest
    .split("\n")
    .map((f) => f.trim())
    .filter((f) => f !== "" && !/^(\u0001\d+\u0001\s*)+$/.test(f));
}

test("Req 5.4: every fragment of every entry maps to a template token, source constant, source field, project field or deep link", () => {
  each((n, style, r) => {
    assert.deepEqual(unmappedFragments(r.text, n), [], `passage ${n}, ${style}`);
  });
});

test("Req 5.4: the checker rejects a phrase that is in research/sources.md but in none of the closed lists", () => {
  const phrase = "John A. Johnson";
  assert.ok(sourcesMd.includes(phrase), "the phrase really is in sources.md");
  for (const style of CITATION_STYLES) {
    const r = buildCitation(3, style, ctxFor(3));
    const bad = entry(r, "newtonEnglish").replace("Indiana University", `${phrase}, Indiana University`);
    const found = unmappedFragments(bad, 3);
    assert.ok(found.some((f) => f.includes("Johnson")), `${style}: ${JSON.stringify(found)}`);
  }
});

test("Req 5.4: the checker rejects an invented phrase and a look-alike locator", () => {
  const r = buildCitation(3, "chicago", ctxFor(3));
  const invented = entry(r, "latin1541").replace("p. 363", "p. 363, Steele and Singer 1928");
  assert.ok(unmappedFragments(invented, 3).some((f) => f.includes("Steele and Singer 1928")));
  const lookalike = entry(r, "latin1541").replace("p. 363", "p. 364");
  assert.ok(unmappedFragments(lookalike, 3).length > 0);
});

test("Req 5.4: every Source_Constant occurs verbatim in research/sources.md (line breaks read as spaces)", () => {
  const flat = sourcesMd.replace(/\s+/g, " ");
  for (const constant of SOURCE_CONSTANTS) assert.ok(flat.includes(constant), constant);
  assert.ok(SOURCE_CONSTANTS.includes("King's College Library, Cambridge"));
});

// ---------- mode independence, bad input, purity ----------

test("Req 4.7: the same text for the same passage, style and base URL in everyday and deep-study mode", () => {
  assert.ok(buildCitation.length <= 3, "buildCitation takes no mode argument");
  const store = createModeStore(null);
  for (const n of PASSAGES) {
    for (const style of CITATION_STYLES) {
      store.setMode("everyday");
      const everyday = buildCitation(n, style, ctxFor(n));
      store.setMode("deep");
      const deep = buildCitation(n, style, ctxFor(n));
      assert.deepEqual(deep, everyday);
    }
  }
});

test("Req 4.8: anything but an integer 1 to 15 gives the Ghost_Message and no entries, in both Styles", () => {
  for (const bad of [0, 16, 1.5, "3", null, undefined, -1, NaN, Infinity, {}, []]) {
    for (const style of CITATION_STYLES) {
      const r = buildCitation(bad, style, ctxFor(3));
      assert.deepEqual(r.lines, [], String(bad));
      assert.equal(r.message, UNKNOWN_PASSAGE);
      assert.equal(r.style, style);
    }
  }
  const unknownStyle = buildCitation(3, "apa", ctxFor(3));
  assert.deepEqual(unknownStyle.lines, []);
  assert.equal(unknownStyle.message, UNKNOWN_PASSAGE);
});

test("Req 7.1: frozen inputs are not mutated and a second call returns identical output", () => {
  const deepFreeze = (o) => {
    if (o && typeof o === "object") for (const v of Object.values(o)) deepFreeze(v);
    return Object.freeze(o);
  };
  const frozen = deepFreeze({ tabletData: structuredClone(tabletData), allowList: structuredClone(allowList), deepLink: link(7) });
  const before = JSON.stringify(frozen);
  for (const style of CITATION_STYLES) {
    const first = buildCitation(7, style, frozen);
    const second = buildCitation(7, style, frozen);
    assert.deepEqual(second, first);
  }
  assert.equal(JSON.stringify(frozen), before);
});

test("Req 7.1: building a citation does not touch the clock or the random generator", () => {
  const { now } = Date;
  const { random } = Math;
  Date.now = () => assert.fail("Date.now called");
  Math.random = () => assert.fail("Math.random called");
  try {
    each(() => {});
  } finally {
    Date.now = now;
    Math.random = random;
  }
});

test("the two styles differ, so the Style choice does something", () => {
  for (const n of PASSAGES) {
    const chicago = buildCitation(n, "chicago", ctxFor(n));
    const mla = buildCitation(n, "mla", ctxFor(n));
    for (const key of ORDER) assert.notEqual(entry(chicago, key), entry(mla, key), `${n} ${key}`);
  }
});
