import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { REPO } from "./fixtures/repo.mjs";

function listFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(rel, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(rel);
  }
  return out;
}
const read = (rel) => fs.readFileSync(path.join(REPO, rel), "utf8");

// This spec's code: models, panels, shared helpers, page boot, validator and hook scripts.
const SOURCES = [...listFiles("src", [".mjs"]), ...listFiles("scripts", [".mjs"])];

const FORBIDDEN = [
  ["innerHTML", /\binnerHTML\b/],
  ["outerHTML", /\bouterHTML\b/],
  ["insertAdjacentHTML", /\binsertAdjacentHTML\b/],
  ["document.write", /\bdocument\s*\.\s*write(ln)?\s*\(/],
  ["eval", /\beval\s*\(/],
  ["new Function", /\bnew\s+Function\b/],
  ["DOMParser / createContextualFragment", /\b(DOMParser|createContextualFragment)\b/],
];

test("the scan finds sources to scan", () => {
  for (const f of ["src/provenance/provenance-panel.mjs", "src/credits/credits-panel.mjs", "src/provenance/provenance-model.mjs", "src/credits/credits-model.mjs", "scripts/validate.mjs", "scripts/hooks/guard-write.mjs"]) {
    assert.ok(SOURCES.includes(f), f);
  }
});

test("no forbidden HTML-building or code-evaluating constructs", () => {
  for (const file of SOURCES) {
    const text = read(file);
    for (const [name, re] of FORBIDDEN) assert.doesNotMatch(text, re, `${file} uses ${name}`);
  }
});

test("no network URL literals in source code", () => {
  for (const file of SOURCES) {
    assert.doesNotMatch(read(file), /https?:\/\/|\bwss?:\/\/|\/\/[a-z0-9-]+\.[a-z]{2,}\//i, `${file} contains a URL literal`);
    assert.doesNotMatch(read(file), /\b(XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b|node:(http|https|net|dgram|tls)\b/, `${file} opens a network channel`);
  }
});

test("fetch is only called with same-origin URLs the page gives it", () => {
  const uses = SOURCES.filter((f) => /\bfetch\s*\(/.test(read(f)));
  assert.deepEqual(uses, ["src/provenance/mount.mjs"]);
  assert.match(read("src/provenance/mount.mjs"), /credentials: "same-origin"/);
});

test("no secrets in the repository's code, data or pages", () => {
  const files = [...SOURCES, ...listFiles("data", [".json"]), ...listFiles("styles", [".css"]), "index.html", ...listFiles(".kiro/hooks", [".json"])];
  for (const file of files) {
    const text = read(file);
    assert.doesNotMatch(text, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, file);
    assert.doesNotMatch(text, /\b(AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|xox[bp]-[A-Za-z0-9-]{10,})\b/, file);
    assert.doesNotMatch(text, /\b(api[_-]?key|secret|token|password)\b\s*[:=]\s*["'][^"']{4,}["']/i, file);
    assert.doesNotMatch(text, /process\.env\.[A-Z_]*(KEY|TOKEN|SECRET|PASSWORD)/, file);
  }
});

test("index.html sets the strict CSP and loads nothing from outside", () => {
  const html = read("index.html");
  const csp = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i.exec(html)?.[1];
  assert.ok(csp, "CSP meta tag present");
  const directives = Object.fromEntries(csp.split(";").map((d) => d.trim().split(/\s+/)).filter((d) => d[0]).map(([k, ...v]) => [k, v.join(" ")]));
  assert.equal(directives["default-src"], "'none'");
  for (const k of ["script-src", "style-src", "img-src", "connect-src"]) assert.equal(directives[k], "'self'", k);
  assert.equal(directives["base-uri"], "'none'");
  assert.equal(directives["form-action"], "'none'");
  assert.ok(!/unsafe-inline|unsafe-eval|\*|https?:/.test(csp), "no loosening in the CSP");

  for (const [, attr, value] of html.matchAll(/\b(src|href|action|poster|data|srcset)\s*=\s*"([^"]*)"/gi)) {
    assert.doesNotMatch(value, /^\s*(https?:)?\/\//i, `${attr}="${value}" is external`);
  }
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, "no inline scripts (the CSP would block them)");
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i, "no inline event handlers");
});

test("CSS imports and url() point nowhere external", () => {
  for (const file of listFiles("styles", [".css"])) {
    const css = read(file);
    assert.doesNotMatch(css, /@import|url\(\s*["']?\s*(https?:)?\/\//i, file);
  }
});
