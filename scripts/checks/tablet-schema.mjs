// Requirements 3, 4, 7, 9.6-9.8: shape and reference integrity of data/tablet.json.
// Every nested read is type-guarded, so one bad item yields one Violation and the
// rest of the file is still checked.

import { makeViolation } from "./violation.mjs";

export const TABLET_FILE = "data/tablet.json";
export const LAYER_KEYS = ["latin1541", "newtonNote", "modern"];
export const NOTE_KINDS = ["Documented", "Translation note", "Interpretation"];
export const IMAGE_ROLES = ["source-page", "context", "decorative-art"];
export const MODERN_SOURCE = "original-2026";
export const NEWTON_HOST = "newton.dlib.indiana.edu";
export const NEWTON_PATH = "/text/ALCH00017/";
function isNewtonFolioLink(link) {
  try {
    const u = new URL(link);
    return u.protocol === "https:" && u.hostname === NEWTON_HOST && u.pathname.startsWith(NEWTON_PATH) && /^#f\d+[rv]$/.test(u.hash);
  } catch {
    return false;
  }
}

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const missing = (v) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

export function checkTabletSchema(fileSource, context) {
  const out = [];
  const add = (rule, location, message) =>
    out.push(makeViolation({ rule: `tablet.${rule}`, file: TABLET_FILE, location, message }));
  const { value, error } = context.tablet;
  if (error) {
    add("unreadable", "file", error);
    return out;
  }
  if (!isObject(value)) {
    add("field-type", "root", "expected a JSON object");
    return out;
  }
  const allowIds = context.allowIds;

  // Required non-empty string. Returns the string, or undefined after reporting.
  function str(obj, key, location, missingRule = "field-missing") {
    const v = obj[key];
    if (missing(v)) {
      add(missingRule, `${location}.${key}`, `"${key}" is missing`);
      return undefined;
    }
    if (typeof v !== "string") {
      add("field-type", `${location}.${key}`, `"${key}" must be a string`);
      return undefined;
    }
    return v;
  }
  function sourceRef(id, location) {
    if (!allowIds.has(id)) add("sourceId-unknown", location, `sourceId "${id}" is not on the allow-list`);
  }

  // Passages
  if (!Array.isArray(value.passages)) {
    add(value.passages === undefined ? "field-missing" : "field-type", "passages", '"passages" must be an array');
  } else {
    const seenNumbers = new Set();
    value.passages.forEach((p, i) => {
      const where = `passages[${i}]`;
      if (!isObject(p)) {
        add("field-type", where, "passage must be an object");
        return;
      }
      const num = p.number;
      let label = where;
      if (missing(num)) add("field-missing", `${where}.number`, '"number" is missing');
      else if (typeof num !== "number" || !Number.isInteger(num)) add("passage-number", `${where}.number`, "passage number must be an integer from 1 to 15");
      else if (num < 1 || num > 15) add("passage-number", `${where}.number`, `passage number ${num} is outside 1 to 15`);
      else {
        label = `passage ${num}`;
        if (seenNumbers.has(num)) add("passage-duplicate", where, `passage number ${num} appears more than once`);
        seenNumbers.add(num);
      }

      if (!isObject(p.layers)) {
        add(p.layers === undefined ? "field-missing" : "field-type", `${label} / layers`, '"layers" must be an object');
      } else {
        for (const key of LAYER_KEYS) {
          const layer = p.layers[key];
          const lw = `${label} / layer ${key}`;
          if (layer === undefined) {
            add("field-missing", lw, `layer "${key}" is missing`);
            continue;
          }
          if (!isObject(layer)) {
            add("field-type", lw, "layer must be an object");
            continue;
          }
          str(layer, "text", lw);
          str(layer, "locator", lw);
          const sid = str(layer, "sourceId", lw, "sourceId-missing");
          if (sid !== undefined) sourceRef(sid, lw);
          if (key === "newtonNote") {
            const link = str(layer, "link", lw);
            if (link !== undefined && !isNewtonFolioLink(link)) {
              add("newton-link", `${lw}.link`, `the link must point at a folio on ${NEWTON_HOST}${NEWTON_PATH}`);
            }
          } else if (layer.link !== undefined) {
            add("field-type", `${lw}.link`, `only the newtonNote layer carries a link`);
          }
        }
      }

      if (p.notes !== undefined && !Array.isArray(p.notes)) {
        add("field-type", `${label} / notes`, '"notes" must be an array');
      } else if (Array.isArray(p.notes)) {
        p.notes.forEach((n, j) => {
          const nw = `${label} / note ${j}`;
          if (!isObject(n)) {
            add("field-type", nw, "note must be an object");
            return;
          }
          const kind = n.kind;
          if (missing(kind)) add("note-kind", nw, 'note "kind" is missing');
          else if (typeof kind !== "string" || !NOTE_KINDS.includes(kind)) add("note-kind", nw, `unrecognised note kind ${JSON.stringify(kind)}`);
          str(n, "text", nw);
          if (n.id !== undefined && typeof n.id !== "string") add("field-type", `${nw}.id`, '"id" must be a string');
          if (n.isModernReading !== undefined && typeof n.isModernReading !== "boolean") add("field-type", `${nw}.isModernReading`, '"isModernReading" must be a boolean');
          if (!Array.isArray(n.sourceIds) || n.sourceIds.length === 0) {
            add("note-sourceIds", nw, '"sourceIds" must be a non-empty array');
          } else {
            n.sourceIds.forEach((sid, k) => {
              if (typeof sid !== "string" || sid === "") add("field-type", `${nw}.sourceIds[${k}]`, "source id must be a non-empty string");
              else sourceRef(sid, `${nw}.sourceIds[${k}]`);
            });
            if (kind === "Interpretation" && !n.sourceIds.includes(MODERN_SOURCE)) {
              add("interpretation-source", nw, `Interpretation notes must cite ${MODERN_SOURCE}`);
            }
          }
        });
      }
    });
  }

  // Images
  if (!Array.isArray(value.images)) {
    add(value.images === undefined ? "field-missing" : "field-type", "images", '"images" must be an array');
  } else {
    value.images.forEach((img, i) => {
      let where = `images[${i}]`;
      if (!isObject(img)) {
        add("field-type", where, "image entry must be an object");
        return;
      }
      if (typeof img.id === "string" && img.id !== "") where = `image ${img.id}`;
      str(img, "id", where);
      str(img, "file", where);
      str(img, "title", where);
      str(img, "credit", where, "image-credit-missing");
      str(img, "rightsStatus", where, "image-rightsStatus-missing");
      if (img.extraCaption !== undefined && typeof img.extraCaption !== "string") add("field-type", `${where}.extraCaption`, '"extraCaption" must be a string');
      const role = img.role;
      if (missing(role)) add("field-missing", `${where}.role`, '"role" is missing');
      else if (!IMAGE_ROLES.includes(role)) add("field-type", `${where}.role`, `role must be one of ${IMAGE_ROLES.join(", ")}`);
      const sid = str(img, "sourceId", where, "sourceId-missing");
      if (sid !== undefined) sourceRef(sid, where);
    });
  }
  return out;
}
