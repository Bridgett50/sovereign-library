// Deep_Link_Module: parses and formats "#passage-N". Pure: arguments in, values out.

import { PASSAGE_COUNT } from "./projector-state.mjs";

export { PASSAGE_COUNT };

const VALID = /^#passage-([1-9][0-9]?)$/;

// { kind: "passage", n } for a valid hash, { kind: "none" } for an empty one, { kind: "invalid" } for the rest.
export function parsePassageHash(hash) {
  if (hash === "" || hash === "#" || hash === null || hash === undefined) return { kind: "none" };
  if (typeof hash !== "string") return { kind: "invalid" };
  const match = VALID.exec(hash);
  if (!match) return { kind: "invalid" };
  const n = Number(match[1]);
  return n >= 1 && n <= PASSAGE_COUNT ? { kind: "passage", n } : { kind: "invalid" };
}

export function formatPassageHash(n) {
  return `#passage-${n}`;
}

// baseUrl is the page address without its hash, supplied by the caller.
export function formatDeepLink(baseUrl, n) {
  return `${baseUrl}${formatPassageHash(n)}`;
}
