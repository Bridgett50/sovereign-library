// Generators for allow-list, tablet data and whole filesets, plus one-fault injection.
// A clean fixture must always pass the Validator with zero Violations.

import { LAYER_SOURCE } from "../../scripts/checks/source-rules.mjs";

export const SOURCE_IDS = ["petreius-1541", "newton-keynes-28", "khunrath-1609", "original-2026"];
const LAYERS = Object.keys(LAYER_SOURCE);
const TEXT = "abcdefghijklmnopqrstuvwxyz ABCDEF.,;:&<>\"'ēūæ";

export const randText = (rng, lo = 3, hi = 30) => {
  const s = rng.str(rng.int(lo, hi), TEXT).trim();
  return s || "t";
};

export function genAllowList(rng) {
  return {
    version: 1,
    sources: SOURCE_IDS.map((id) => ({
      id,
      what: randText(rng),
      rights: randText(rng),
      whereVerified: rng.bool() ? "https://example.org/" + randText(rng, 2, 8).replace(/\s/g, "") : randText(rng),
    })),
  };
}

export function genTablet(rng, { minPassages = 2, maxImages = 4 } = {}) {
  const count = rng.int(minPassages, 15);
  const numbers = rng.shuffle(Array.from({ length: 15 }, (_, i) => i + 1)).slice(0, count).sort((a, b) => a - b);
  const passages = numbers.map((number) => {
    const layers = {};
    for (const key of LAYERS) {
      layers[key] = { text: randText(rng), sourceId: LAYER_SOURCE[key], locator: randText(rng, 2, 10) };
      if (key === "newtonNote") layers[key].link = "https://newton.dlib.indiana.edu/text/ALCH00017/normalized#f2r";
    }
    const notes = [];
    for (let i = 0, n = rng.int(1, 4); i < n; i++) {
      const kind = rng.pick(["Documented", "Translation note", "Interpretation"]);
      const pool = ["petreius-1541", "newton-keynes-28", "original-2026"];
      let sourceIds = pool.filter(() => rng.bool());
      if (kind === "Interpretation" && !sourceIds.includes("original-2026")) sourceIds.push("original-2026");
      if (!sourceIds.length) sourceIds = [rng.pick(pool)];
      const note = { id: `p${number}-n${i}`, kind, text: randText(rng), sourceIds };
      if (rng.bool(0.2)) note.isModernReading = true;
      notes.push(note);
    }
    return { number, layers, notes };
  });
  const images = [];
  for (let i = 0, n = rng.int(1, maxImages); i < n; i++) {
    const sourceId = rng.pick(SOURCE_IDS);
    const role = sourceId === "khunrath-1609" ? "context" : sourceId === "petreius-1541" ? "source-page" : rng.pick(["context", "source-page"]);
    const img = {
      id: `img-${i}`,
      file: `assets/sources/img-${i}.jpg`,
      title: randText(rng),
      sourceId,
      credit: randText(rng),
      rightsStatus: randText(rng, 3, 14),
      role,
    };
    if (rng.bool()) img.extraCaption = randText(rng);
    images.push(img);
  }
  return { version: 1, passages, images };
}

// A whole clean fileset: allow-list, tablet and one asset file per image.
export function genFileset(rng, opts) {
  const allowList = genAllowList(rng);
  const tablet = genTablet(rng, opts);
  const files = {
    "data/rights-allowlist.json": JSON.stringify(allowList, null, 2),
    "data/tablet.json": JSON.stringify(tablet, null, 2),
  };
  for (const img of tablet.images) files[img.file] = "x";
  return { allowList, tablet, files };
}

export const FAULT_FAMILIES = [
  "layer-sourceId-missing",
  "sourceId-unknown",
  "image-credit-missing",
  "image-rightsStatus-missing",
  "wrong-type",
  "field-missing",
  "number-out-of-range",
  "number-duplicate",
  "note-kind-bad",
];

// Mutates a deep copy of tablet with exactly one fault. Returns { tablet, rule, where }.
export function injectFault(rng, tablet, family) {
  const t = structuredClone(tablet);
  const p = rng.pick(t.passages);
  const key = rng.pick(LAYERS);
  const img = rng.pick(t.images);
  switch (family) {
    case "layer-sourceId-missing":
      delete p.layers[key].sourceId;
      return { tablet: t, rule: "tablet.sourceId-missing", where: `passage ${p.number} / layer ${key}` };
    case "sourceId-unknown":
      img.sourceId = "stolen-" + rng.int(1, 999);
      return { tablet: t, rule: "tablet.sourceId-unknown", where: `image ${img.id}` };
    case "image-credit-missing":
      delete img.credit;
      return { tablet: t, rule: "tablet.image-credit-missing", where: `image ${img.id}` };
    case "image-rightsStatus-missing":
      delete img.rightsStatus;
      return { tablet: t, rule: "tablet.image-rightsStatus-missing", where: `image ${img.id}` };
    case "wrong-type":
      p.layers[key].text = rng.pick([42, true, ["x"], { a: 1 }]);
      return { tablet: t, rule: "tablet.field-type", where: `passage ${p.number} / layer ${key}` };
    case "field-missing":
      delete p.layers[key].locator;
      return { tablet: t, rule: "tablet.field-missing", where: `passage ${p.number} / layer ${key}` };
    case "number-out-of-range": {
      const i = t.passages.indexOf(p);
      p.number = rng.pick([0, -3, 16, 99, 2.5]);
      return { tablet: t, rule: "tablet.passage-number", where: `passages[${i}]` };
    }
    case "number-duplicate": {
      const other = t.passages.find((q) => q !== p);
      other.number = p.number;
      return { tablet: t, rule: "tablet.passage-duplicate", where: "passages[" };
    }
    case "note-kind-bad": {
      const q = t.passages[0];
      if (rng.bool()) delete q.notes[0].kind;
      else q.notes[0].kind = rng.pick(["Rumor", "documented", 7]);
      return { tablet: t, rule: "tablet.note-kind", where: `passage ${q.number} / note 0` };
    }
    default:
      throw new Error("unknown family " + family);
  }
}

export function withTablet(fileset, tablet) {
  return { ...fileset.files, "data/tablet.json": JSON.stringify(tablet, null, 2) };
}
