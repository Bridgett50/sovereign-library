// Small, dependency-free CSS helpers for the restyle tests. They read the real stylesheets as text.
// Tests find CSS by custom property and by selector text, never by line number.
import path from "node:path";

export function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/**
 * Value of the first declaration of a custom property (or any property), read up to its
 * top-level ";" (parenthesis and quote depth aware), trimmed. Returns null if absent.
 */
export function declValue(css, name) {
  const text = stripComments(css);
  const re = new RegExp(`(^|[;{\\s])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:`, "g");
  const m = re.exec(text);
  if (!m) return null;
  let i = m.index + m[0].length;
  const start = i;
  let depth = 0;
  let quote = null;
  for (; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if ((c === ";" && depth === 0) || (c === "}" && depth === 0)) break;
  }
  return text.slice(start, i).trim();
}

/**
 * Every style rule in the sheet, in source order, including rules inside @media and @supports.
 * Each is { selectors: string[], body: string, context: string[] } where context lists the
 * enclosing at-rule preludes (for example "@media (max-width: 480px)"). @keyframes and
 * @font-face blocks are skipped.
 */
export function parseRules(css) {
  const text = stripComments(css);
  const rules = [];
  const context = [];
  let prelude = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "{") {
      const head = prelude.trim();
      prelude = "";
      if (/^@(media|supports)\b/i.test(head)) {
        context.push(head.replace(/\s+/g, " "));
        continue;
      }
      // find the end of this block, balancing nested braces
      let depth = 1;
      let j = i + 1;
      for (; j < text.length && depth > 0; j++) {
        if (text[j] === "{") depth++;
        else if (text[j] === "}") depth--;
      }
      const body = text.slice(i + 1, j - 1);
      if (!head.startsWith("@")) {
        const selectors = splitTopLevel(head, ",").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
        rules.push({ selectors, body, context: [...context] });
      }
      i = j - 1;
    } else if (c === "}") {
      context.pop();
      prelude = "";
    } else if (c === ";" && prelude.trim().startsWith("@")) {
      prelude = "";
    } else prelude += c;
  }
  return rules;
}

function splitTopLevel(s, sep) {
  const out = [];
  let depth = 0;
  let cur = "";
  for (const c of s) {
    if (c === "(" || c === "[") depth++;
    if (c === ")" || c === "]") depth--;
    if (c === sep && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out;
}

const norm = (s) => s.replace(/\s+/g, " ").trim();

/** All rules whose selector list contains `selector` exactly (whitespace-normalized). */
export function ruleBodies(css, selector) {
  const want = norm(selector);
  return parseRules(css).filter((r) => r.selectors.includes(want));
}

/** Body of the first rule whose selector list contains `selector`, or null. */
export function ruleBody(css, selector) {
  const r = ruleBodies(css, selector)[0];
  return r ? r.body : null;
}

/** Every url() argument, unquoted, in source order. */
export function urlsIn(css) {
  return [...stripComments(css).matchAll(/url\(\s*(["']?)([^"')]*)\1\s*\)/g)].map((m) => m[2].trim());
}

/** Every rgba(r, g, b, a) in the text as [[r, g, b], a]. */
export function rgbaLayers(text) {
  const out = [];
  for (const m of stripComments(text).matchAll(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/g)) {
    out.push([[Number(m[1]), Number(m[2]), Number(m[3])], Number(m[4])]);
  }
  return out;
}

/** Composite layers (in order) over a #rrggbb base, per sRGB channel. Returns #rrggbb. */
export function compositeOver(baseHex, layers) {
  const n = parseInt(baseHex.slice(1), 16);
  let rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  for (const [color, alpha] of layers) rgb = rgb.map((v, i) => v * (1 - alpha) + color[i] * alpha);
  return "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}

/** Resolve a url() found in `cssFile` (repo-relative, posix) to a repo-relative posix path. */
export function resolveUrl(cssFile, url) {
  const clean = url.split(/[?#]/)[0];
  return path.posix.normalize(path.posix.join(path.posix.dirname(cssFile), clean));
}
