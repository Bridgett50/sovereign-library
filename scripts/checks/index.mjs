// runAllChecks(fileSource) -> Violation[]. The one entry point shared by the CLI,
// the tests and the Write_Guard hook. Never throws.

import { makeViolation } from "./violation.mjs";
import { checkAllowList, ALLOW_LIST_FILE } from "./allow-list.mjs";
import { checkTabletSchema, TABLET_FILE } from "./tablet-schema.mjs";
import { checkTabletKeys } from "./tablet-keys.mjs";
import { checkSourceRules } from "./source-rules.mjs";
import { checkAssets } from "./assets.mjs";
import { checkIndianaText } from "./indiana-text.mjs";

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

export function loadJson(fileSource, rel) {
  let text;
  try {
    text = fileSource.readFile(rel);
  } catch (err) {
    return { value: null, error: `cannot read ${rel}: ${err.message}` };
  }
  if (text === null) return { value: null, error: `${rel} is missing` };
  try {
    return { value: JSON.parse(text), error: null };
  } catch (err) {
    return { value: null, error: `${rel} is not valid JSON (${err.message})` };
  }
}

// Loads both JSON files once. An unreadable file is treated as empty so that the
// remaining checks still run.
export function buildContext(fileSource) {
  const allowList = loadJson(fileSource, ALLOW_LIST_FILE);
  const tablet = loadJson(fileSource, TABLET_FILE);
  const sources = isObject(allowList.value) && Array.isArray(allowList.value.sources) ? allowList.value.sources : [];
  const allowIds = new Set(sources.filter((s) => isObject(s) && typeof s.id === "string").map((s) => s.id));
  const t = isObject(tablet.value) ? tablet.value : {};
  return {
    allowList,
    tablet,
    allowIds,
    tabletData: {
      passages: Array.isArray(t.passages) ? t.passages : [],
      images: Array.isArray(t.images) ? t.images : [],
    },
  };
}

const CHECKS = [
  ["allow-list", ALLOW_LIST_FILE, checkAllowList],
  ["tablet-schema", TABLET_FILE, checkTabletSchema],
  ["tablet-keys", TABLET_FILE, checkTabletKeys],
  ["source-rules", TABLET_FILE, checkSourceRules],
  ["assets", "assets", checkAssets],
  ["indiana-text", "data/tablet.json", checkIndianaText],
];

export function runAllChecks(fileSource) {
  const context = buildContext(fileSource);
  const out = [];
  for (const [name, file, check] of CHECKS) {
    try {
      out.push(...check(fileSource, context));
    } catch (err) {
      out.push(makeViolation({ rule: `internal.${name}`, file, location: name, message: `check could not finish: ${err.message}` }));
    }
  }
  return out;
}

export { checkAllowList };
