// Decorative owner art (images[] role and allow-list source). It is never a witness, so it backs no text.
export const DECORATIVE_ROLE = "decorative-art";
export const DECORATIVE_SOURCE_IDS = Object.freeze(["concept-art-chatgpt-2026"]);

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
