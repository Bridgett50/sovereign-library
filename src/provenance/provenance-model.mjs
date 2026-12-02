// Provenance_Model: pure data contract for the Provenance panel (and for LUMINA citations).
// Reads only its two data arguments. No DOM, no network, no mutation.

import { UNKNOWN_PASSAGE } from "../shared/ghost-messages.mjs";
import { resolveSource } from "../shared/sources.mjs";

export const UNKNOWN_PASSAGE_MESSAGE = UNKNOWN_PASSAGE;

// Canonical record order. The panel shows the first three by default, and newtonLatin in deep-study mode.
export const LAYER_KEYS = ["latin1541", "newtonLatin", "newtonEnglish", "modern"];

export const LAYER_LABELS = {
  latin1541: "Transcription of the 1541 Petreius page (printer's abbreviations expanded)",
  newtonLatin: "Newton's Latin copy, Keynes MS 28 (normalized spelling)",
  newtonEnglish: "Newton's wording from Keynes MS 28 (normalized spelling)",
  modern: "Modern rendering (original to this project)",
};

// Assumption 10, from research/sources.md.
export const MODERN_DISCLOSURE =
  "Written for this project on Nov 6, 2026, reusing an earlier prototype by the same owner " +
  "(repo Bridgett50/sovereign-library-shelf, disclosed). Lightly revised Dec 2, 2026 only where the 1541 Latin differs.";

const MODERN_SOURCE = "original-2026";

function empty() {
  return { passage: null, records: [], notes: [], message: UNKNOWN_PASSAGE_MESSAGE };
}

export function getProvenance(tabletData, allowList, passageNumber) {
  if (!Number.isInteger(passageNumber) || passageNumber < 1 || passageNumber > 15) return empty();
  const passages = tabletData && Array.isArray(tabletData.passages) ? tabletData.passages : [];
  const passage = passages.find((p) => p && p.number === passageNumber);
  if (!passage) return empty();

  const layers = passage.layers && typeof passage.layers === "object" ? passage.layers : {};
  const records = [];
  for (const layerKey of LAYER_KEYS) {
    const layer = layers[layerKey];
    if (!layer || typeof layer !== "object") continue;
    const source = resolveSource(allowList, layer.sourceId);
    records.push({
      layerKey,
      label: LAYER_LABELS[layerKey],
      sourceId: source.id,
      what: source.what,
      rights: source.rights,
      whereVerified: source.whereVerified,
      locator: String(layer.locator ?? ""),
      disclosure: source.id === MODERN_SOURCE ? MODERN_DISCLOSURE : null,
    });
  }

  const notes = (Array.isArray(passage.notes) ? passage.notes : [])
    .filter((n) => n && typeof n === "object")
    .map((n) => ({
      id: typeof n.id === "string" ? n.id : null,
      kind: n.kind,
      text: String(n.text ?? ""),
      isModernReading: n.isModernReading === true,
      sources: (Array.isArray(n.sourceIds) ? n.sourceIds : []).map((id) => resolveSource(allowList, id)),
    }));

  return { passage: passageNumber, records, notes, message: null };
}
