// Requirement 3: fixed layer/source mapping and the Khunrath / Petreius image rules.

import { makeViolation } from "./violation.mjs";
import { TABLET_FILE, LAYER_KEYS } from "./tablet-schema.mjs";

export const LAYER_SOURCE = {
  latin1541: "petreius-1541",
  newtonLatin: "newton-keynes-28",
  newtonEnglish: "newton-keynes-28",
  modern: "original-2026",
};
const KHUNRATH = "khunrath-1609";
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

export function checkSourceRules(fileSource, context) {
  const out = [];
  const add = (rule, location, message) =>
    out.push(makeViolation({ rule: `source.${rule}`, file: TABLET_FILE, location, message }));
  const tablet = context.tabletData;

  tablet.passages.forEach((p, i) => {
    if (!isObject(p)) return;
    const label = Number.isInteger(p.number) ? `passage ${p.number}` : `passages[${i}]`;
    if (isObject(p.layers)) {
      for (const key of LAYER_KEYS) {
        const layer = p.layers[key];
        if (!isObject(layer) || typeof layer.sourceId !== "string" || layer.sourceId === "") continue;
        const where = `${label} / layer ${key}`;
        if (layer.sourceId !== LAYER_SOURCE[key]) {
          add("layer-mapping", where, `layer "${key}" must cite ${LAYER_SOURCE[key]}, not ${layer.sourceId}`);
        }
        if (layer.sourceId === KHUNRATH) add("khunrath-not-text", where, "khunrath-1609 is a context image only and cannot back a text layer");
      }
    }
    if (Array.isArray(p.notes)) {
      p.notes.forEach((n, j) => {
        if (isObject(n) && Array.isArray(n.sourceIds) && n.sourceIds.includes(KHUNRATH)) {
          add("khunrath-not-text", `${label} / note ${j}`, "khunrath-1609 is a context image only and cannot back a note");
        }
      });
    }
  });

  tablet.images.forEach((img, i) => {
    if (!isObject(img)) return;
    const where = typeof img.id === "string" && img.id ? `image ${img.id}` : `images[${i}]`;
    if (img.sourceId === KHUNRATH && img.role !== "context") {
      add("khunrath-role", where, 'an image citing khunrath-1609 must have role "context"');
    }
    if (img.sourceId === "petreius-1541" && img.role !== "source-page") {
      add("petreius-role", where, 'an image citing petreius-1541 must have role "source-page"');
    }
  });
  return out;
}
