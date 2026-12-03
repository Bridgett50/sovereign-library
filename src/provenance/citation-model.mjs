// Citation_Model: pure builder of Chicago-like and MLA-like citations for the three layers of a passage.
// Reads only its arguments. No DOM, no network, no clock, no randomness, no mutation.
// Every fragment is a template token, a source constant, a field from the data, a project field
// or the passage deep link. No date is ever generated: the reader fills in `accessed [date]`.

import { UNKNOWN_PASSAGE } from "../shared/ghost-messages.mjs";
import { getProvenance } from "./provenance-model.mjs";

export const CITATION_STYLES = Object.freeze(["chicago", "mla"]);

const LABEL_1541 = "1541 Latin";
const LABEL_NEWTON = "Summary of Newton's manuscript";
const WORDING = "Newton's wording:";
const LABEL_MODERN = "Modern rendering (original to this project)";
const ACCESSED = "accessed [date]";

// Structural words and punctuation only. The entries without a letter are the split points of the provenance check.
export const TEMPLATE_TOKENS = Object.freeze([
  LABEL_1541,
  LABEL_NEWTON,
  WORDING,
  LABEL_MODERN,
  "in",
  "p.",
  "f.",
  "ed.",
  ACCESSED,
  ", ",
  ". ",
  ": ",
  " (",
  ")",
  '"',
  ".",
  ",",
]);

// Closed list. Each occurs verbatim in research/sources.md (test/citation-model.test.mjs checks it).
export const SOURCE_CONSTANTS = Object.freeze([
  "Nuremberg",
  "Johannes Petreius",
  "1541",
  "De Alchemia",
  "Tabula Smaragdina",
  "Keynes MS 28",
  "King's College Library, Cambridge",
  "The Chymistry of Isaac Newton",
  "William R. Newman",
  "Indiana University",
  "2010",
]);

const [PLACE, PRINTER, PRINT_YEAR, BOOK, TEXT_TITLE, MANUSCRIPT, LIBRARY, PROJECT_NAME, EDITOR, HOST, TRANSCRIPTION_YEAR] = SOURCE_CONSTANTS;

// Project_Fields (product steering) and the author named by the newton-keynes-28 `what` field.
const PROJECT_TITLE = "The Sovereign Library: First Working Shelf";
const OWNER = "Loving Grace Technologies";
const PROJECT_YEAR = "2026";
const AUTHOR = "Isaac Newton";

const LAYER_ORDER = Object.freeze(["latin1541", "newtonNote", "modern"]);

const fail = (style) => ({ style, lines: [], message: UNKNOWN_PASSAGE });

const printed = `${BOOK} (${PLACE}: ${PRINTER}, ${PRINT_YEAR})`;
const edition = `${PROJECT_NAME}, ed. ${EDITOR}, ${HOST}, ${TRANSCRIPTION_YEAR}`;
const project = `${PROJECT_TITLE}, ${OWNER}, ${PROJECT_YEAR}`;

function latin1541(style, record) {
  const head = style === "mla" ? `"${LABEL_1541}." ${TEXT_TITLE}. ${printed}` : `${LABEL_1541}. ${TEXT_TITLE}, in ${printed}`;
  return `${head}, ${record.locator}, ${ACCESSED}`;
}

// Our own summary of the manuscript. His wording is only linked: the link is the record's `link`, else its whereVerified page.
function newton(style, record) {
  const head = style === "mla" ? `"${LABEL_NEWTON}." ${AUTHOR}. ${MANUSCRIPT}` : `${AUTHOR}, ${LABEL_NEWTON}, ${MANUSCRIPT}`;
  return `${head}, ${LIBRARY}, ${record.locator}. ${WORDING} ${edition}, ${record.link ?? record.whereVerified}, ${ACCESSED}`;
}

function modern(style, deepLink) {
  const head = style === "mla" ? `"${LABEL_MODERN}."` : `${LABEL_MODERN}.`;
  return `${head} ${project}, ${deepLink}`;
}

/**
 * @param {number} passageNumber integer 1 to 15
 * @param {"chicago"|"mla"} style
 * @param {{tabletData: object, allowList: object, deepLink: string}} ctx deepLink is built by the caller
 */
export function buildCitation(passageNumber, style, ctx) {
  if (!CITATION_STYLES.includes(style)) return fail(style);
  const { tabletData, allowList, deepLink } = ctx && typeof ctx === "object" ? ctx : {};
  const prov = getProvenance(tabletData, allowList, passageNumber);
  if (prov.message) return fail(style);

  const makers = {
    latin1541: (r) => latin1541(style, r),
    newtonNote: (r) => newton(style, r),
    modern: () => modern(style, String(deepLink ?? "")),
  };
  const lines = [];
  for (const layerKey of LAYER_ORDER) {
    const record = prov.records.find((r) => r.layerKey === layerKey);
    if (record) lines.push({ layerKey, text: makers[layerKey](record) });
  }
  return { style, lines, text: lines.map((l) => l.text).join("\n\n") };
}
