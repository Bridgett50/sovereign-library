// Requirement 1: data/rights-allowlist.json is well-formed and matches the Steering_Table.

import { makeViolation } from "./violation.mjs";

export const ALLOW_LIST_FILE = "data/rights-allowlist.json";
export const STEERING_FILE = ".kiro/steering/rights-allowlist.md";
export const FIXED_SOURCE_IDS = ["petreius-1541", "newton-keynes-28", "khunrath-1609", "original-2026"]; // required
export const OPTIONAL_SOURCE_IDS = ["concept-art-chatgpt-2026"]; // allowed, never required
const FIELDS = ["id", "what", "rights", "whereVerified"];

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isText = (v) => typeof v === "string" && v.trim() !== "";

// Strip Markdown emphasis markers and surrounding whitespace.
export function normalizeCell(cell) {
  return String(cell).replace(/\*/g, "").trim();
}

// Split one Markdown table row into cells. Purpose-built: leading/trailing pipes are
// dropped and "\|" is kept as a literal pipe inside a cell.
export function splitTableRow(line) {
  let body = line.trim();
  if (body.startsWith("|")) body = body.slice(1);
  if (body.endsWith("|") && !body.endsWith("\\|")) body = body.slice(0, -1);
  const cells = [];
  let cur = "";
  for (let i = 0; i < body.length; i++) {
    if (body[i] === "\\" && body[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (body[i] === "|") {
      cells.push(cur);
      cur = "";
    } else {
      cur += body[i];
    }
  }
  cells.push(cur);
  return cells;
}

// Rows of the Steering_Table: [{ id, what, rights, whereVerified }] with normalized cells.
export function parseSteeringTable(markdown) {
  const rows = [];
  for (const line of String(markdown).split(/\r?\n/)) {
    if (!line.trim().startsWith("|")) continue;
    const cells = splitTableRow(line).map(normalizeCell);
    if (cells.length < 4) continue;
    if (/^:?-{3,}:?$/.test(cells[0]) || cells[0].toLowerCase() === "id") continue;
    rows.push({ id: cells[0], what: cells[1], rights: cells[2], whereVerified: cells[3] });
  }
  return rows;
}

export function checkAllowList(fileSource, context) {
  const out = [];
  const add = (rule, location, message) =>
    out.push(makeViolation({ rule: `allowlist.${rule}`, file: ALLOW_LIST_FILE, location, message }));
  const { value, error } = context.allowList;
  if (error) {
    add("unreadable", "file", error);
    return out;
  }
  if (!isObject(value) || !Array.isArray(value.sources)) {
    add("shape", "root", 'expected an object with a "sources" array');
    return out;
  }
  const sources = value.sources;
  const seen = new Set();
  sources.forEach((s, i) => {
    const where = `sources[${i}]`;
    if (!isObject(s)) {
      add("shape", where, "source entry is not an object");
      return;
    }
    for (const f of FIELDS) {
      if (!isText(s[f])) add("field", `${where}.${f}`, `"${f}" must be a non-empty string`);
    }
    if (typeof s.id === "string") {
      if (seen.has(s.id)) add("duplicate-id", where, `duplicate source id "${s.id}"`);
      seen.add(s.id);
      if (!FIXED_SOURCE_IDS.includes(s.id) && !OPTIONAL_SOURCE_IDS.includes(s.id)) {
        add("unknown-id", where, `source id "${s.id}" is not one of the allowed ids`);
      }
    }
  });
  for (const id of FIXED_SOURCE_IDS) {
    if (!seen.has(id)) add("missing-id", "sources", `source "${id}" is missing`);
  }

  // Parity with the Steering_Table, when that file exists.
  let steering = null;
  try {
    steering = fileSource.exists(STEERING_FILE) ? fileSource.readFile(STEERING_FILE) : null;
  } catch {
    steering = null;
  }
  if (steering !== null) {
    const rows = parseSteeringTable(steering);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const listed = new Map(sources.filter((s) => isObject(s) && typeof s.id === "string").map((s) => [s.id, s]));
    for (const row of rows) {
      const s = listed.get(row.id);
      if (!s) {
        add("parity-missing", "sources", `source "${row.id}" is in the Steering_Table but not in the allow-list`);
        continue;
      }
      for (const f of ["what", "rights", "whereVerified"]) {
        if (s[f] !== row[f]) add("parity-cell", `${row.id}.${f}`, `differs from the Steering_Table cell`);
      }
    }
    for (const id of listed.keys()) {
      if (!byId.has(id)) add("parity-extra", "sources", `source "${id}" is not in the Steering_Table`);
    }
  }
  return out;
}
