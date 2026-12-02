// Task 12: closed set of layer keys, and every sourceId / sourceIds anywhere in
// data/tablet.json must be on the allow-list. The schema check already covers the
// four known layers, note sourceIds and image sourceIds; those spots are skipped
// here so each fault is reported once.

import { makeViolation } from "./violation.mjs";
import { TABLET_FILE, LAYER_KEYS } from "./tablet-schema.mjs";

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

export function checkTabletKeys(fileSource, context) {
  const out = [];
  const add = (rule, location, message) =>
    out.push(makeViolation({ rule: `tablet.${rule}`, file: TABLET_FILE, location, message }));
  const { value, error } = context.tablet;
  if (error || !isObject(value)) return out; // reported by tablet-schema
  const allowIds = context.allowIds;

  const passageLabel = (i) => {
    const n = Array.isArray(value.passages) && isObject(value.passages[i]) ? value.passages[i].number : undefined;
    return Number.isInteger(n) && n >= 1 && n <= 15 ? `passage ${n}` : `passages[${i}]`;
  };
  const describe = (segs) => {
    let head = "";
    let rest = segs;
    if (segs[0] === "passages" && typeof segs[1] === "number") {
      head = passageLabel(segs[1]);
      rest = segs.slice(2);
      if (rest[0] === "layers" && typeof rest[1] === "string") {
        head += ` / layer ${rest[1]}`;
        rest = rest.slice(2);
      }
    }
    const tail = rest.map((s, k) => (typeof s === "number" ? `[${s}]` : k === 0 && head === "" ? s : `.${s}`)).join("");
    return [head, tail].filter(Boolean).join(head && tail ? " / " : "") || "root";
  };

  const alreadyChecked = (s) => {
    const last = s[s.length - 1];
    if (s[0] === "passages" && s[2] === "layers" && LAYER_KEYS.includes(s[3]) && s.length === 5 && last === "sourceId") return true;
    if (s[0] === "passages" && s[2] === "notes" && s.length === 5 && last === "sourceIds") return true;
    if (s[0] === "images" && s.length === 3 && last === "sourceId") return true;
    return false;
  };
  const badRef = (id) => typeof id !== "string" || !allowIds.has(id);
  const show = (id) => (typeof id === "string" ? `"${id}"` : JSON.stringify(id) ?? String(id));

  function walk(node, segs) {
    if (Array.isArray(node)) {
      node.forEach((item, i) => walk(item, [...segs, i]));
      return;
    }
    if (!isObject(node)) return;
    for (const [key, child] of Object.entries(node)) {
      const here = [...segs, key];
      if (segs[0] === "passages" && segs.length === 3 && segs[2] === "layers" && !LAYER_KEYS.includes(key)) {
        add("layer-unknown", describe(here), `layer "${key}" is not one of ${LAYER_KEYS.join(", ")}`);
      }
      if (key === "sourceId" && !alreadyChecked(here)) {
        if (badRef(child)) add("sourceId-unknown", describe(here), `sourceId ${show(child)} is not on the allow-list`);
      } else if (key === "sourceIds" && !alreadyChecked(here)) {
        const ids = Array.isArray(child) ? child : [child];
        ids.forEach((id, k) => {
          if (badRef(id)) add("sourceId-unknown", describe(Array.isArray(child) ? [...here, k] : here), `sourceId ${show(id)} is not on the allow-list`);
        });
      } else {
        walk(child, here);
      }
    }
  }
  walk(value, []);
  return out;
}
