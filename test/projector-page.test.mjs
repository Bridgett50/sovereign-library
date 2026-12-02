// scroll-projector Requirements 3, 10-13: static checks of the page shell and the render layer.
import test from "node:test";
import assert from "node:assert/strict";
import { readRepoFile } from "./fixtures/repo.mjs";
import { LABELS } from "../src/projector/render.mjs";

const html = readRepoFile("index.html");
const css = readRepoFile("styles/library.css");
const render = readRepoFile("src/projector/render.mjs");
const main = readRepoFile("src/main.mjs");

test("the page loads one module entry point and both local stylesheets", () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(scripts, ['<script type="module" src="src/main.mjs">']);
  assert.match(html, /href="styles\/provenance\.css"/);
  assert.match(html, /href="styles\/library\.css"/);
});

test("the LUMINA mount point, scroll, projector and stage exist with stable ids", () => {
  for (const id of ["lumina-mount", "scroll", "passages", "projector", "stage", "projector-status", "credits-button", "atmosphere"]) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(html, /id="lumina-mount"[^>]*aria-label="LUMINA/);
  assert.match(main, /MOUNT_ID/);
  assert.match(html, /mock guide/i);
});

test("the product name is exact", () => {
  assert.match(html, /<title>The Sovereign Library: First Working Shelf<\/title>/);
});

test("every projector control is a real button, input or select with a label", () => {
  for (const id of ["ctl-prev", "ctl-next", "ctl-reveal", "ctl-examine", "ctl-compare", "ctl-zoom-out", "ctl-zoom-in", "ctl-mode", "credits-button"]) {
    assert.match(html, new RegExp(`<button type="button" id="${id}"`), id);
  }
  assert.match(html, /<label for="ctl-passage"/);
  for (const [key, value] of Object.entries(LABELS)) {
    const text = typeof value === "function" ? value(7) : value;
    assert.ok(typeof text === "string" && text.length > 3, key);
  }
  assert.match(LABELS.selectPassage(7), /7/);
});

test("typography uses system serif stacks only", () => {
  assert.doesNotMatch(css, /@font-face|@import/);
  assert.match(css, /"Iowan Old Style"/);
});

test("touch targets, focus ring, a single layer breakpoint and reduced motion are defined", () => {
  assert.match(css, /--touch-target-min:\s*44px/);
  assert.match(css, /:focus-visible\s*{[^}]*outline:\s*3px solid/);
  const narrow = css.slice(css.indexOf("@media (max-width: 720px)"));
  assert.match(narrow.slice(0, 600), /\.passage\s*{\s*grid-template-columns:\s*minmax\(0, 1fr\)/);
  const rm = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(rm, /\.sheet[^{]*{[^}]*animation:\s*none/);
  assert.match(main, /prefers-reduced-motion: reduce/);
});

test("the papyrus lays itself out on load", () => {
  assert.match(css, /\.sheet\s*{[^}]*animation:\s*lay-out/);
  assert.match(css, /@keyframes lay-out/);
});

test("the render layer never builds markup from strings", () => {
  for (const text of [render, main]) {
    assert.doesNotMatch(text, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function/);
  }
  assert.match(render, /from "\.\.\/shared\/dom\.mjs"/);
});

// cite-and-link Requirements 1.4, 3, 7.2, 7.3: page-level checks for the deep link, Copy link and citation wiring.
test("the toolbar gets a labelled Copy link control and main.mjs wires the hash controller and citation block", () => {
  assert.match(render, /export function createCopyLink/);
  assert.match(render, /LABELS\.copyLink/);
  assert.match(render, /toolbar/);
  assert.equal(LABELS.copyLink.startsWith("Copy link"), true);
  assert.match(main, /import \{ createHashController \} from "\.\/projector\/hash-controller\.mjs"/);
  assert.match(main, /import \{ createCitationBlock \} from "\.\/provenance\/citation-block\.mjs"/);
  assert.match(main, /createProvenancePanel\(null, \{ tabletData, allowList \}, \{ citationBlock \}\)/);
  assert.match(main, /createHashController\(\{\s*win: window,\s*projector,\s*onInvalid[\s\S]*?\}\)\.attach\(\)/);
  assert.match(main, /UNKNOWN_PASSAGE/);
  assert.match(main, /is-ghost/);
  assert.match(main, /location\.origin \+ location\.pathname \+ location\.search/);
});

test("this feature adds no inline script and leaves the CSP meta tag as it was", () => {
  const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)?.[1];
  assert.equal(csp, "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'");
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i);
  for (const file of ["src/projector/deep-link.mjs", "src/projector/hash-controller.mjs", "src/shared/clipboard.mjs", "src/provenance/citation-model.mjs", "src/provenance/citation-block.mjs"]) {
    assert.doesNotMatch(readRepoFile(file), /innerHTML|outerHTML|insertAdjacentHTML|\beval\s*\(|new Function/, file);
  }
});
