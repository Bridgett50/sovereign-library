// LUMINA_Engine: the guide's brain. Pure and deterministic: no DOM, no network, no randomness,
// no clock, no environment. Every Response is composed only from the already-loaded
// data/tablet.json and data/rights-allowlist.json (see .kiro/steering/lumina-voice.md).
//
// Data shape (canonical, from scripts/build-data.mjs):
//   tablet.passages[]: { number, layers: { latin1541|newtonLatin|newtonEnglish|modern: { text, sourceId, locator } },
//                        plainSense?: { text, sourceId, locator }, notes: [{ id, kind, text, sourceIds, isModernReading? }] }
//   allowList.sources[]: { id, what, rights, whereVerified }
// Mode is the mode-store value: "deep" or anything else (treated as "everyday").

import { UNKNOWN_PASSAGE, GHOST_ERROR, EMPTY_COMPARE, OFFLINE_ASSET } from "../shared/ghost-messages.mjs";
import { resolveSource } from "../shared/sources.mjs";
import { COMPARE_LAYERS, PASSAGE_COUNT } from "../projector/projector-state.mjs";
import { SHORT_LABELS, MODERN_LABEL, PLAIN_SENSE_LABEL } from "../projector/view-models.mjs";

// ---------- labels ----------

export const LABEL = Object.freeze({
  documented: "Documented",
  translationNote: "Translation note",
  interpretation: "Interpretation",
});
const LABEL_VALUES = Object.freeze(Object.values(LABEL));
export const TRUTH_NOTE_TAG = "Truth note";

// ---------- ghost errors (exact text lives in src/shared/ghost-messages.mjs) ----------

export const GHOST_ERRORS = Object.freeze({
  unknownPassageError: UNKNOWN_PASSAGE,
  blockedSourceError: GHOST_ERROR,
  emptyCompareError: EMPTY_COMPARE,
  offlineAssetError: OFFLINE_ASSET,
});

export function makeGhostError(type) {
  return { type, statements: [{ text: GHOST_ERRORS[type], label: null, ghost: true }] };
}

// ---------- opening lines and intros ----------

export const OPENING_LINES = Object.freeze([
  "The candles lean in. Something old wants to be read.",
  "A cold draft turns the page. Listen closely.",
  "The lamp flickers green. The tablet is awake.",
  "Dust lifts from the shelf. Old eyes are watching.",
  "Something whispers from the margin. I will translate the whisper.",
  "The scroll creaks. Do not worry, I am holding the light.",
]);

export const ACTIONS = Object.freeze(["explain", "explore", "compare", "factVsSpeculation"]);

export function pickOpeningLine(action, passageNumber) {
  const a = Math.max(0, ACTIONS.indexOf(action));
  const n = Number.isInteger(passageNumber) ? passageNumber : 0;
  return OPENING_LINES[(n + a) % OPENING_LINES.length];
}

const INTROS = Object.freeze({
  explain: (n) => `Here is passage ${n} in plain words.`,
  explore: (n) => `Here are possible meanings of passage ${n}. They are readings, not facts.`,
  factVsSpeculation: (n) => `Here is passage ${n} sorted into what is documented, what differs between the texts, and what is only interpretation.`,
  compare: () => "Here are the two side by side, with every difference our sources record.",
});

export const NONE_RECORDED = Object.freeze({
  interpretations: "No interpretations are recorded for this passage.",
  translationNotes: "No differences between the texts are recorded for this passage.",
  documented: "No documented notes are recorded for this passage.",
});

export const ABOUT_TEXT =
  "LUMINA is a mock guide. She composes every answer on your device from this shelf's own data: " +
  "no network connection, no API key, and no real language model. She can only repeat and sort what the sources record.";

export function aboutDisclosure() {
  return { text: ABOUT_TEXT };
}

// ---------- the two featured truth notes ----------
// Both are Documented in research/sources.md ("Verified differences between witnesses", items 2 and 9).
// Each entry is applied only when the note with that id exists in the data, so nothing here can
// outlive the data. Evidence quotes must be exact substrings of the layer text, or they are dropped.

export const TRUTH_NOTES = Object.freeze({
  2: Object.freeze({
    noteId: "p2-doc-9",
    headline: "“As above, so below” is not in the text.",
    detail:
      "Neither the 1541 Latin nor Newton's version contains that phrase. " +
      "They say that what is below is like what is above.",
    short: "The famous phrase isn't there",
    evidence: Object.freeze([
      { layer: "latin1541", quote: "Quod est inferius, est sicut quod est superius" },
      { layer: "newtonLatin", quote: "Quod est inferius est sicut id quod est superius" },
      { layer: "newtonEnglish", quote: "That which is below is like that which is above" },
    ]),
  }),
  3: Object.freeze({
    noteId: "p3-tn-2",
    headline: "Meditation or mediation?",
    detail:
      "Both Latin witnesses read “meditatione”, which means “by meditation”. " +
      "Newton's English says “by the mediation of one”. " +
      "Newton's Latin also adds “et consilio” (“and counsel”). " +
      "Whether Newton read a source that said “mediatione” is not documented.",
    short: "Meditation or mediation?",
    alsoKind: LABEL.translationNote,
    evidence: Object.freeze([
      { layer: "latin1541", quote: "meditatione unius" },
      { layer: "newtonLatin", quote: "meditatione et consilio unius" },
      { layer: "newtonEnglish", quote: "by the mediation of one" },
    ]),
  }),
});

// ---------- small helpers ----------

const isDeep = (options) => options != null && typeof options === "object" && options.mode === "deep";
export const resolveMode = (mode) => (mode === "deep" ? "deep" : "everyday");
export const isPassageNumber = (n) => Number.isInteger(n) && n >= 1 && n <= PASSAGE_COUNT;
const isLayerKey = (k) => typeof k === "string" && COMPARE_LAYERS.includes(k);
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const nonEmpty = (s) => typeof s === "string" && s.trim() !== "";

function findPassage(tabletData, n) {
  const list = tabletData && Array.isArray(tabletData.passages) ? tabletData.passages : [];
  return list.find((p) => isObject(p) && p.number === n) ?? null;
}

function allowedIds(allowList) {
  const list = allowList && Array.isArray(allowList.sources) ? allowList.sources : [];
  return new Set(list.filter((s) => isObject(s) && nonEmpty(s.id)).map((s) => s.id));
}

export function isAllowed(sourceIds, allowList) {
  const ok = allowedIds(allowList);
  return Array.isArray(sourceIds) && sourceIds.length > 0 && sourceIds.every((id) => ok.has(id));
}

// The only place a content Statement is made. Returns null for anything malformed,
// so a bad data field can never reach a Response (labels and sources are mandatory).
function buildStatement(label, text, sourceIds, extra = {}) {
  if (!LABEL_VALUES.includes(label)) return null;
  if (!nonEmpty(text)) return null;
  if (!Array.isArray(sourceIds) || sourceIds.length === 0 || !sourceIds.every(nonEmpty)) return null;
  return { text, label, sourceIds: [...sourceIds], origin: null, locator: null, ...extra };
}

function withCitations(statement, allowList, deep) {
  if (!statement || !deep) return statement;
  const locator = statement.locator ?? "";
  return {
    ...statement,
    citations: statement.sourceIds.map((id) => {
      const s = resolveSource(allowList, id);
      return { sourceId: id, what: s.what, rights: s.rights, locator };
    }),
  };
}

const NOTE_LABELS = { Documented: LABEL.documented, "Translation note": LABEL.translationNote, Interpretation: LABEL.interpretation };

function layerStatement(passage, key) {
  const layer = passage.layers && passage.layers[key];
  if (!isObject(layer)) return null;
  return buildStatement(LABEL.documented, layer.text, [layer.sourceId], {
    origin: key === "modern" ? MODERN_LABEL : SHORT_LABELS[key],
    locator: nonEmpty(layer.locator) ? layer.locator : null,
    layerKey: key,
  });
}

function plainSenseStatement(passage) {
  const ps = passage.plainSense;
  if (!isObject(ps)) return null;
  // Our own summary of the passage: a reading, so it is labelled as one.
  return buildStatement(LABEL.interpretation, ps.text, [ps.sourceId], {
    origin: PLAIN_SENSE_LABEL,
    locator: nonEmpty(ps.locator) ? ps.locator : null,
    plainSense: true,
  });
}

function truthNoteStatement(passage, deep) {
  const config = TRUTH_NOTES[passage.number];
  if (!config) return null;
  const note = (Array.isArray(passage.notes) ? passage.notes : []).find((n) => isObject(n) && n.id === config.noteId);
  if (!note) return null;
  const evidence = [];
  for (const e of config.evidence) {
    if (!deep && e.layer !== "newtonEnglish") continue; // Latin witness lines are deep-study only
    const layer = passage.layers && passage.layers[e.layer];
    if (!isObject(layer) || typeof layer.text !== "string" || !layer.text.includes(e.quote)) continue;
    evidence.push({
      layerKey: e.layer,
      label: SHORT_LABELS[e.layer],
      quote: e.quote,
      locator: nonEmpty(layer.locator) ? layer.locator : "",
      sourceId: layer.sourceId,
    });
  }
  const s = buildStatement(LABEL.documented, `${config.headline} ${config.detail}`, note.sourceIds, {
    origin: "Documented in the sources",
    truth: true,
    noteId: note.id,
    headline: config.headline,
    detail: config.detail,
    alsoKind: config.alsoKind ?? null,
    evidence,
    passage: passage.number,
  });
  return s;
}

function noteStatements(passage, deep) {
  const out = { documented: [], translationNote: [], interpretation: [] };
  const notes = Array.isArray(passage.notes) ? passage.notes : [];
  for (const n of notes) {
    if (!isObject(n)) continue;
    const label = NOTE_LABELS[n.kind];
    if (!label) continue; // unrecognized kind: excluded
    if (label !== LABEL.interpretation && TRUTH_NOTES[passage.number]?.noteId === n.id) {
      const t = truthNoteStatement(passage, deep);
      if (t) {
        out.documented.push(t);
        continue;
      }
    }
    const extra = { origin: label === LABEL.interpretation ? "Interpretation (original to this project)" : "Documented in the sources", noteId: n.id ?? null, passage: passage.number };
    if (label === LABEL.interpretation) {
      extra.modernReading = n.isModernReading === true;
      extra.own = n.id === `p${passage.number}-interp-passage`;
    }
    const s = buildStatement(label, n.text, n.sourceIds, extra);
    if (!s) continue;
    if (label === LABEL.documented) out.documented.push(s);
    else if (label === LABEL.translationNote) out.translationNote.push(s);
    else out.interpretation.push(s);
  }
  out.interpretation.sort((a, b) => Number(b.own === true) - Number(a.own === true));
  return out;
}

function placeholder(label, text) {
  return buildStatement(label, text, ["original-2026"], { origin: "LUMINA", placeholder: true });
}

// Shared tail: allow-list gate, citations, opening line. `statements` may contain nulls.
function finish(type, passageNumber, allowList, options, statements, extra = {}) {
  const deep = isDeep(options);
  const list = statements.filter(Boolean);
  const all = [...list, ...Object.values(extra.sections ?? {}).flat()];
  if (all.some((s) => !isAllowed(s.sourceIds, allowList))) return makeGhostError("blockedSourceError");
  const decorate = (s) => withCitations(s, allowList, deep);
  const sections = extra.sections
    ? Object.fromEntries(Object.entries(extra.sections).map(([k, v]) => [k, v.map(decorate)]))
    : undefined;
  const response = {
    type,
    passage: passageNumber,
    mode: deep ? "deep" : "everyday",
    openingLine: pickOpeningLine(type, passageNumber),
    intro: extra.intro ?? INTROS[type](passageNumber),
    statements: sections ? Object.values(sections).flat() : list.map(decorate),
  };
  if (sections) response.sections = sections;
  if (extra.heading) response.heading = extra.heading;
  return response;
}

function gate(options, passageNumber, tabletData) {
  if (options != null && typeof options === "object" && options.assetUnavailable === true) return makeGhostError("offlineAssetError");
  if (!isPassageNumber(passageNumber) || !findPassage(tabletData, passageNumber)) return makeGhostError("unknownPassageError");
  return null;
}

// ---------- Actions ----------

export function explain(tabletData, allowList, passageNumber, options = {}) {
  const early = gate(options, passageNumber, tabletData);
  if (early) return early;
  const p = findPassage(tabletData, passageNumber);
  const deep = isDeep(options);
  const statements = [layerStatement(p, "modern"), plainSenseStatement(p)];
  if (deep) statements.push(layerStatement(p, "latin1541"), layerStatement(p, "newtonLatin"), layerStatement(p, "newtonEnglish"));
  statements.push(truthNoteStatement(p, deep));
  return finish("explain", passageNumber, allowList, options, statements);
}

export function explore(tabletData, allowList, passageNumber, options = {}) {
  const early = gate(options, passageNumber, tabletData);
  if (early) return early;
  const p = findPassage(tabletData, passageNumber);
  const { interpretation } = noteStatements(p, isDeep(options));
  const statements = interpretation.length ? interpretation : [placeholder(LABEL.documented, NONE_RECORDED.interpretations)];
  return finish("explore", passageNumber, allowList, options, statements);
}

export function factVsSpeculation(tabletData, allowList, passageNumber, options = {}) {
  const early = gate(options, passageNumber, tabletData);
  if (early) return early;
  const p = findPassage(tabletData, passageNumber);
  const deep = isDeep(options);
  const notes = noteStatements(p, deep);
  const layerKeys = deep ? ["modern", "latin1541", "newtonLatin", "newtonEnglish"] : ["modern", "newtonEnglish"];
  const documented = [...notes.documented, ...layerKeys.map((k) => layerStatement(p, k))].filter(Boolean);
  const plain = plainSenseStatement(p);
  const interpretation = [...(plain ? [plain] : []), ...notes.interpretation];
  const sections = {
    documented: documented.length ? documented : [placeholder(LABEL.documented, NONE_RECORDED.documented)],
    translationNote: notes.translationNote.length ? notes.translationNote : [placeholder(LABEL.translationNote, NONE_RECORDED.translationNotes)],
    interpretation: interpretation.length ? interpretation : [placeholder(LABEL.interpretation, NONE_RECORDED.interpretations)],
  };
  return finish("factVsSpeculation", passageNumber, allowList, options, [], { sections });
}

function compareGate(options) {
  if (options != null && typeof options === "object" && options.assetUnavailable === true) return makeGhostError("offlineAssetError");
  return null;
}

export function compareLayers(tabletData, allowList, passageNumber, layerA, layerB, options = {}) {
  const offline = compareGate(options);
  if (offline) return offline;
  if (layerA == null || layerB == null || layerA === layerB || !isLayerKey(layerA) || !isLayerKey(layerB)) return makeGhostError("emptyCompareError");
  const early = gate(options, passageNumber, tabletData);
  if (early) return early;
  const p = findPassage(tabletData, passageNumber);
  const deep = isDeep(options);
  const notes = noteStatements(p, deep);
  const statements = [layerStatement(p, layerA), layerStatement(p, layerB), ...notes.documented, ...notes.translationNote];
  const heading = `Passage ${passageNumber}: ${SHORT_LABELS[layerA]} and ${SHORT_LABELS[layerB]}`;
  return finish("compare", passageNumber, allowList, options, statements, { heading });
}

export function comparePassages(tabletData, allowList, passageA, passageB, layerKey = "modern", options = {}) {
  const offline = compareGate(options);
  if (offline) return offline;
  if (passageA == null || passageB == null || passageA === passageB) return makeGhostError("emptyCompareError");
  if (!isPassageNumber(passageA) || !isPassageNumber(passageB) || !findPassage(tabletData, passageA) || !findPassage(tabletData, passageB)) {
    return makeGhostError("unknownPassageError");
  }
  if (!isLayerKey(layerKey)) return makeGhostError("emptyCompareError");
  const deep = isDeep(options);
  const pa = findPassage(tabletData, passageA);
  const pb = findPassage(tabletData, passageB);
  const na = noteStatements(pa, deep);
  const nb = noteStatements(pb, deep);
  const statements = [
    { ...layerStatement(pa, layerKey), passage: passageA },
    { ...layerStatement(pb, layerKey), passage: passageB },
    ...na.documented, ...na.translationNote, ...nb.documented, ...nb.translationNote,
  ].map((s) => (s && s.text ? s : null));
  const heading = `${SHORT_LABELS[layerKey]}: passages ${passageA} and ${passageB}`;
  return finish("compare", passageA, allowList, options, statements, { heading });
}

// Passages that carry a truth note in the data, for the guide's "start here" buttons.
export function truthNotePassages(tabletData, allowList) {
  const out = [];
  for (const key of Object.keys(TRUTH_NOTES)) {
    const n = Number(key);
    const p = findPassage(tabletData, n);
    const t = p ? truthNoteStatement(p, false) : null;
    if (t && isAllowed(t.sourceIds, allowList)) out.push({ number: n, short: TRUTH_NOTES[key].short });
  }
  return out;
}
