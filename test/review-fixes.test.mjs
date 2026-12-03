// Fixes from the Cursor review and the No-Slop pass 5 (Dec 2, 2026): honest rights footer, no builder notes in the
// app, no green or night-library leftovers, mobile path above the sheet, layer names for screen readers, Copy link.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { REPO, readRepoFile, realTablet } from "./fixtures/repo.mjs";
import { ruleBodies, stripComments } from "./fixtures/css-parse.mjs";
import { OPENING_LINES } from "../src/lumina/lumina.mjs";
import { sourceLabel, SOURCE_LABELS } from "../src/shared/sources.mjs";

const html = readRepoFile("index.html");
const css = readRepoFile("styles/library.css");
const walk = (dir) => fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

test("footer: states each rights claim exactly, and never calls the concept art a source or public domain", () => {
  const footer = html.slice(html.indexOf('<footer class="site-footer">'), html.indexOf("</footer>"));
  assert.match(footer, /1541 printed book is public domain/);
  assert.match(footer, /Khunrath's 1609 engraving in the United States/);
  assert.match(footer, /Newton's wording is linked from Indiana University's page, not reproduced/);
  assert.match(footer, /owner's ChatGPT concept art: decoration, not a source and not public domain/);
  assert.doesNotMatch(footer, /Every text and image here is public domain/);
});

test("builder notes and raw source ids never reach the data or the page text", () => {
  const data = JSON.stringify(realTablet());
  for (const note of ["do not claim it", "label as modern", "This build does not use", "a modern reading; label"]) {
    assert.ok(!data.includes(note), `data: ${note}`);
    assert.ok(!html.includes(note), `html: ${note}`);
  }
  for (const f of walk("src").filter((f) => f.endsWith(".mjs"))) {
    const text = readRepoFile(f);
    assert.doesNotMatch(text, /["'`]Source ID["'`]/, f);
    assert.doesNotMatch(text, /text:\s*(?:prov|record|layer|s)\.sourceId\s*[,}]/, `${f} prints a raw source id`);
  }
});

test("source labels are reader-facing names for every allow-list id", () => {
  const ids = JSON.parse(readRepoFile("data/rights-allowlist.json")).sources.map((s) => s.id);
  for (const id of ids) {
    assert.ok(SOURCE_LABELS[id], `a label for ${id}`);
    assert.notEqual(sourceLabel(id), id);
    assert.doesNotMatch(sourceLabel(id), /-\d{4}$|^[a-z]+-[a-z]+-\d/);
  }
});

test("LUMINA and the steering files no longer talk about green or emerald light, or a night library", () => {
  for (const line of OPENING_LINES) assert.doesNotMatch(line, /green|emerald|lamp|candle/i, line);
  for (const f of walk(".kiro/steering")) {
    const text = readRepoFile(f);
    assert.doesNotMatch(text, /emerald light|emerald glow|gold\/emerald|at night/i, f);
  }
  assert.doesNotMatch(readRepoFile(".kiro/steering/lumina-voice.md"), /small emerald light/);
  assert.match(readRepoFile(".kiro/steering/lumina-voice.md"), /scripted guide, not an AI/);
  assert.match(readRepoFile(".kiro/steering/product.md"), /sunlit stone manuscript room/);
});

test("the stylesheet has no night-library comment, no unused papyrus grain and no dead candle or shelf rules", () => {
  assert.doesNotMatch(readRepoFile("styles/library.css").split("\n").slice(0, 3).join("\n"), /night library|parchment scroll|lantern/i);
  assert.doesNotMatch(css, /--papyrus-grain/);
  assert.doesNotMatch(css, /\.candle|\.flame|\.moon-window|\.shelves/);
  assert.doesNotMatch(css, /the night library/i);
});

test("mobile: the 1-2-3 path sits above the sheet, the tabs after it, and the layer names stay in the page", () => {
  const small = css.slice(css.lastIndexOf("@media (max-width: 1099px)"));
  assert.match(small, /\.intro \{ display: contents; \}/);
  assert.match(small, /\.intro \.path \{ order: -3;/);
  assert.match(small, /\.scroll \{ order: -2; \}/);
  assert.match(small, /\.material-menu \{ order: 2;/);
  const phone = css.slice(css.indexOf("@media (max-width: 720px) {\n  /* The heads stay"));
  assert.doesNotMatch(phone.slice(0, 900), /\.column-heads \{ display: none/);
  assert.doesNotMatch(css, /\.intro \.eyebrow, \.intro \.path-progress, \.intro \.path-cue \{ display: none; \}/, "the path is not hidden on phones");
  // layer names reach screen readers: heads are not aria-hidden, labels are visually hidden (not display:none) on wide screens
  assert.doesNotMatch(html, /id="column-heads"[^>]*aria-hidden/);
  const label = ruleBodies(css, ".cell-label").find((r) => !r.context.length).body;
  assert.doesNotMatch(label, /display:\s*none/);
  assert.match(label, /clip:\s*rect\(0 0 0 0\)/);
  const render = readRepoFile("src/projector/render.mjs");
  assert.doesNotMatch(render, /col-head[^\n]*aria-hidden[^\n]*text: c\.label/);
});

test("Copy link is a main control beside the passage picker, not in the More tray", () => {
  const render = readRepoFile("src/projector/render.mjs");
  assert.match(render, /doc\.querySelector\("\.passage-picker"\)/);
  assert.match(render, /picker\.after\(copyLink\.group\)/);
  assert.doesNotMatch(render, /tray\.append\(copyLink\.group\)/);
});

test("Source notes are short, the tabs say they are coming, and the Khunrath block is pale", () => {
  const lede = html.match(/<p class="lede">([^<]*)<\/p>/)[1];
  assert.ok(lede.split(/\s+/).length <= 32, "the Source notes lede is short enough to show in full");
  assert.match(html, /Parchment <span class="menu-soon">soon<\/span>/);
  assert.match(html, /Scroll <span class="menu-soon">soon<\/span>/);
  const fig = ruleBodies(css, ".atmosphere-figure").find((r) => !r.context.length).body;
  assert.match(fig, /rgba\(\s*247\s*,\s*241\s*,\s*227/);
  assert.doesNotMatch(fig, /var\(--night\)|#5c4616|box-shadow:[^;]*rgba\(0, 0, 0, 0\.65/, "no dark gold frame");
  const cap = ruleBodies(css, ".atmosphere-figure figcaption").find((r) => !r.context.length).body;
  assert.doesNotMatch(cap, /var\(--night\)|var\(--text\)/, "the caption is dark ink on the pale card");
});

test("the demo recorder's overlays use the room's brass and ink, not the old green", () => {
  const rec = readRepoFile("docs/demo/tools/record.mjs");
  assert.doesNotMatch(rec, /#7ff0c0|rgba\(\s*120\s*,\s*230\s*,\s*180/i);
});
