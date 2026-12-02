// Pure view models: data/tablet.json (+ allow-list, state, mode) -> plain render-ready objects.
// No DOM. Every label a visitor reads about where text comes from is decided here.

import { LAYER_LABELS } from "../provenance/provenance-model.mjs";
import { getCredits } from "../credits/credits-model.mjs";
import { resolveSource } from "../shared/sources.mjs";
import { UNKNOWN_PASSAGE, EMPTY_COMPARE } from "../shared/ghost-messages.mjs";
import { ZOOM_STEPS, DEFAULT_ZOOM_INDEX } from "./projector-state.mjs";

export const PRIMARY_LAYERS = Object.freeze(["latin1541", "newtonEnglish", "modern"]);
export const WITNESS_LAYER = "newtonLatin";

export const MODERN_LABEL = LAYER_LABELS.modern; // "Modern rendering (original to this project)"
export const PLAIN_SENSE_LABEL = "Plain sense (original to this project)";
export const INTERPRETATION_LABEL = "Interpretation";

// Short column labels. The modern one is the full required label, never shortened.
export const SHORT_LABELS = Object.freeze({
  latin1541: "Latin, as printed in 1541",
  newtonLatin: "Newton's Latin copy",
  newtonEnglish: "Newton's English",
  modern: MODERN_LABEL,
});

const CITES = {
  latin1541: "De Alchemia (Petreius, 1541)",
  newtonLatin: "Keynes MS 28",
  newtonEnglish: "Keynes MS 28",
  modern: null,
};

export const STATUS_MESSAGES = Object.freeze({
  ok: null,
  "select-rejected": UNKNOWN_PASSAGE,
  "compare-incomplete": EMPTY_COMPARE,
  "reveal-rejected": "Pick a passage on the scroll first, then I can project it.",
  "examine-rejected": "Pick a passage on the scroll first, then I can project it.",
});

const passagesOf = (t) => (t && Array.isArray(t.passages) ? t.passages : []);
const findPassage = (t, n) => passagesOf(t).find((p) => p && p.number === n) ?? null;
const isDeep = (mode) => mode === "deep";

export function caption(key, layer) {
  const locator = layer && typeof layer.locator === "string" ? layer.locator : "";
  return CITES[key] ? `${CITES[key]}, ${locator}` : locator;
}

function cell(passage, key) {
  const layer = passage.layers?.[key];
  if (!layer) return null;
  return { key, label: SHORT_LABELS[key], caption: caption(key, layer), text: String(layer.text ?? "") };
}

function plainSense(passage) {
  const ps = passage.plainSense;
  return ps && typeof ps.text === "string" ? { label: PLAIN_SENSE_LABEL, text: ps.text, sourceId: ps.sourceId } : null;
}

const isOwnInterpretation = (passage, note) => note.id === `p${passage.number}-interp-passage`;

export function splitNotes(passage) {
  const notes = Array.isArray(passage.notes) ? passage.notes.filter((n) => n && typeof n === "object") : [];
  const facts = notes
    .filter((n) => n.kind === "Documented" || n.kind === "Translation note")
    .map((n) => ({ kind: n.kind, label: n.kind, text: String(n.text ?? ""), sourceIds: [...(n.sourceIds ?? [])] }));
  const own = notes.find((n) => n.kind === "Interpretation" && isOwnInterpretation(passage, n));
  const general = notes
    .filter((n) => n.kind === "Interpretation" && !isOwnInterpretation(passage, n))
    .map((n) => ({ label: INTERPRETATION_LABEL, text: String(n.text ?? ""), modernReading: n.isModernReading === true }));
  return {
    facts,
    interpretation: own ? { label: INTERPRETATION_LABEL, text: String(own.text ?? "") } : null,
    tabletInterpretations: general,
  };
}

export function modeViewModel(mode) {
  const deepStudy = isDeep(mode);
  return {
    mode: deepStudy ? "deep" : "everyday",
    deepStudy,
    layerKeys: deepStudy ? ["latin1541", WITNESS_LAYER, "newtonEnglish", "modern"] : [...PRIMARY_LAYERS],
    showWitness: deepStudy,
    showFullCitations: deepStudy,
    showTabletInterpretations: deepStudy,
    toggleLabel: deepStudy ? "Deep study: on" : "Deep study: off",
  };
}

const ROMAN = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export function romanNumeral(n) {
  let out = "";
  let rest = n;
  for (const [v, sym] of ROMAN) {
    while (rest >= v) {
      out += sym;
      rest -= v;
    }
  }
  return out;
}

export function scrollViewModel(tabletData, mode = "everyday") {
  const m = modeViewModel(mode);
  return {
    columns: PRIMARY_LAYERS.map((key) => ({ key, label: SHORT_LABELS[key] })),
    passages: passagesOf(tabletData).map((p) => ({
      number: p.number,
      numeral: romanNumeral(p.number),
      cells: PRIMARY_LAYERS.map((key) => cell(p, key)).filter(Boolean),
      witness: m.showWitness ? cell(p, WITNESS_LAYER) : null,
    })),
  };
}

export function zoomViewModel(state) {
  const level = Number.isInteger(state?.zoomLevel) ? state.zoomLevel : DEFAULT_ZOOM_INDEX;
  return {
    level,
    scale: ZOOM_STEPS[level],
    percent: Math.round(ZOOM_STEPS[level] * 100),
    canZoomIn: level < ZOOM_STEPS.length - 1,
    canZoomOut: level > 0,
  };
}

export function hologramViewModel(tabletData, state, mode = "everyday") {
  if (!state || !state.revealed || state.selectedPassage === null) return null;
  const p = findPassage(tabletData, state.selectedPassage);
  if (!p) return null;
  const m = modeViewModel(mode);
  return {
    number: p.number,
    total: passagesOf(tabletData).length,
    layers: m.layerKeys.map((key) => cell(p, key)).filter(Boolean),
    plainSense: plainSense(p),
    zoom: zoomViewModel(state),
  };
}

function provenanceOf(allowList, layer) {
  const source = resolveSource(allowList, layer.sourceId);
  return { sourceId: source.id, locator: String(layer.locator ?? ""), what: source.what, rights: source.rights };
}

export function examineViewModel(tabletData, allowList, state, mode = "everyday") {
  if (!state || state.view !== "examine" || state.selectedPassage === null) return null;
  const p = findPassage(tabletData, state.selectedPassage);
  if (!p) return null;
  const m = modeViewModel(mode);
  const { facts, interpretation, tabletInterpretations } = splitNotes(p);
  const region = p.sourceRegion && typeof p.sourceRegion === "object" ? p.sourceRegion : null;
  const images = getCredits(tabletData, allowList);
  const sourceImage = region ? images.find((img) => img.imageId === region.imageId) ?? null : null;
  return {
    number: p.number,
    plainSense: plainSense(p),
    layers: m.layerKeys
      .filter((key) => p.layers?.[key])
      .map((key) => ({ ...cell(p, key), provenance: provenanceOf(allowList, p.layers[key]) })),
    notes: facts,
    interpretation,
    tabletInterpretations: m.showTabletInterpretations ? tabletInterpretations : [],
    sourceRegion: region
      ? {
          approximate: true,
          xPct: region.xPct,
          yPct: region.yPct,
          widthPct: region.widthPct,
          heightPct: region.heightPct,
          label: `Approximate region of passage ${p.number} on the 1541 page`,
        }
      : null,
    sourceImage,
    showFullProvenance: m.showFullCitations,
    zoom: zoomViewModel(state),
  };
}

export function compareViewModel(tabletData, allowList, state) {
  if (!state || state.view !== "compare" || !state.compare) return null;
  const targets = [];
  for (const t of state.compare.targets) {
    const p = findPassage(tabletData, t.passage);
    const layer = p?.layers?.[t.layer];
    if (!layer) return null;
    targets.push({
      passage: t.passage,
      layer: t.layer,
      heading: `Passage ${t.passage}: ${SHORT_LABELS[t.layer]}`,
      label: SHORT_LABELS[t.layer],
      text: String(layer.text ?? ""),
      provenance: provenanceOf(allowList, layer),
    });
  }
  const seen = new Set();
  const notes = [];
  for (const n of [...new Set(targets.map((t) => t.passage))]) {
    for (const f of splitNotes(findPassage(tabletData, n)).facts) {
      if (seen.has(f.text)) continue;
      seen.add(f.text);
      notes.push({ ...f, passage: n });
    }
  }
  const title =
    state.compare.mode === "layers"
      ? `Passage ${targets[0].passage}: two layers side by side`
      : `${SHORT_LABELS[targets[0].layer]}: passages ${targets[0].passage} and ${targets[1].passage}`;
  return { mode: state.compare.mode, title, targets, notes, zoom: zoomViewModel(state) };
}

// Every allow-list source the data actually uses, in allow-list order, plus every image credit.
export function creditsViewModel(tabletData, allowList) {
  const used = new Map();
  const mark = (id, use) => {
    if (typeof id !== "string" || !id) return;
    if (!used.has(id)) used.set(id, new Set());
    used.get(id).add(use);
  };
  for (const p of passagesOf(tabletData)) {
    for (const layer of Object.values(p.layers ?? {})) mark(layer?.sourceId, "passage text");
    if (p.plainSense) mark(p.plainSense.sourceId, "plain-sense summaries");
    for (const n of p.notes ?? []) for (const id of n?.sourceIds ?? []) mark(id, n.kind === "Interpretation" ? "interpretations" : "notes");
  }
  for (const img of tabletData?.images ?? []) mark(img?.sourceId, "image");
  const order = (allowList?.sources ?? []).map((s) => s.id);
  const ids = [...used.keys()].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return {
    sources: ids.map((id) => ({ ...resolveSource(allowList, id), usedFor: [...used.get(id)] })),
    images: getCredits(tabletData, allowList),
  };
}

export function statusMessage(state) {
  return STATUS_MESSAGES[state?.status] ?? null;
}

// ---------- the one clear path (QC pass 1) ----------

export const PATH_CUE = "1 Choose a passage, 2 LUMINA explains, 3 Examine the 1541 page";
export const PATH_STEPS = Object.freeze(["Choose a passage", "LUMINA explains", "Examine the 1541 page"]);

// Where is the visitor on Choose -> LUMINA explains -> Examine?
// Nothing selected: step 0 and the Begin button is the one primary action.
// A passage is selected (LUMINA explains on select): step 2. The examine view: step 3.
export function pathViewModel(state) {
  const chosen = state?.selectedPassage != null;
  const current = !chosen ? 0 : state.view === "examine" ? 3 : 2;
  const steps = PATH_STEPS.map((text, i) => {
    const n = i + 1;
    const status = current === 0 ? "todo" : n < current ? "done" : n === current ? "current" : "todo";
    return { n, text, status };
  });
  return {
    chosen,
    current,
    showBegin: !chosen,
    steps,
    progressText: chosen ? `Step ${current} of ${PATH_STEPS.length}: ${PATH_STEPS[current - 1]}` : null,
  };
}

// The short line for the polite status region. Never the LUMINA answer, never a whole view.
export function announcement(state) {
  const problem = statusMessage(state);
  if (problem) return problem;
  const n = state?.selectedPassage;
  if (n == null) return "";
  switch (state.lastAction) {
    case "reveal":
      return `Passage ${n} revealed`;
    case "examine":
      return `Passage ${n} examined`;
    case "compare":
      return "Comparison projected";
    case "select":
      if (state.view === "hologram") return `Passage ${n} revealed`;
      if (state.view === "examine") return `Passage ${n} examined`;
      if (state.view === "none") return `Passage ${n} is lit. Reveal it, or Examine its sources.`;
      return `Passage ${n} selected`;
    default:
      return ""; // enlarge: the zoom <output> already announces the new size
  }
}

export function modeAnnouncement(mode) {
  return `Deep study ${mode === "deep" ? "on" : "off"}`;
}
