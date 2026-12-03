// Decorative owner art (images[] role and allow-list source). It is never a witness, so it backs no text.
export const DECORATIVE_ROLE = "decorative-art";
export const DECORATIVE_SOURCE_IDS = Object.freeze(["concept-art-chatgpt-2026"]);

// Reader-facing names for the sources. Raw ids ("petreius-1541") are for the data, never for the page.
export const SOURCE_LABELS = Object.freeze({
  "petreius-1541": "De Alchemia (Petreius, 1541)",
  "newton-keynes-28": "Keynes MS 28 (Newton)",
  "khunrath-1609": "Khunrath, Amphitheatrum (1609)",
  "original-2026": "this project (2026)",
  "concept-art-chatgpt-2026": "concept art (not a source)",
});
export const sourceLabel = (id) => SOURCE_LABELS[id] ?? String(id);

// Look up an allow-list Source by id. Pure; tolerates missing data.

export function resolveSource(allowList, id) {
  const list = allowList && Array.isArray(allowList.sources) ? allowList.sources : [];
  const hit = list.find((s) => s && s.id === id);
  return {
    id: String(id),
    what: hit && typeof hit.what === "string" ? hit.what : "",
    rights: hit && typeof hit.rights === "string" ? hit.rights : "",
    whereVerified: hit && typeof hit.whereVerified === "string" ? hit.whereVerified : "",
  };
}
