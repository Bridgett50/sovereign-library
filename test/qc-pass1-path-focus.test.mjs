// QC pass 1, fixes 1-3: one clear path, focus + short live announcements, narrow-screen reachability.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readRepoFile } from "./fixtures/repo.mjs";
import { installFakeDom, find, fire } from "./fixtures/fake-dom.mjs";
import { realAllowList, realTablet } from "./fixtures/repo.mjs";
import { createCreditsPanel, CREDITS_OPENED, CREDITS_CLOSED } from "../src/credits/credits-panel.mjs";
import { createProjectorState } from "../src/projector/projector-state.mjs";
import { pathViewModel, announcement, modeAnnouncement, PATH_CUE, PATH_STEPS } from "../src/projector/view-models.mjs";
import { UNKNOWN_PASSAGE } from "../src/shared/ghost-messages.mjs";

after(installFakeDom());

const html = readRepoFile("index.html");
const css = readRepoFile("styles/library.css");
const render = readRepoFile("src/projector/render.mjs");
const luminaPanel = readRepoFile("src/lumina/lumina-panel.mjs");

// ---------- 1. one clear path ----------

test("the orientation cue is the exact one-line wording", () => {
  assert.equal(PATH_CUE, "1 Choose a passage, 2 LUMINA explains, 3 Examine the 1541 page");
  assert.deepEqual([...PATH_STEPS], ["Choose a passage", "LUMINA explains", "Examine the 1541 page"]);
});

test("pathViewModel: Begin is the only action until a passage is chosen", () => {
  const p = createProjectorState();
  const none = pathViewModel(p.getState());
  assert.equal(none.showBegin, true);
  assert.equal(none.current, 0);
  assert.equal(none.progressText, null);
  assert.ok(none.steps.every((s) => s.status === "todo"));
});

test("pathViewModel: progress follows select -> LUMINA explains -> examine", () => {
  const p = createProjectorState();
  p.select(4);
  let m = pathViewModel(p.getState());
  assert.equal(m.showBegin, false);
  assert.deepEqual(m.steps.map((s) => s.status), ["done", "current", "todo"]);
  assert.equal(m.progressText, "Step 2 of 3: LUMINA explains");
  p.reveal();
  assert.equal(pathViewModel(p.getState()).current, 2);
  p.examine();
  m = pathViewModel(p.getState());
  assert.deepEqual(m.steps.map((s) => s.status), ["done", "done", "current"]);
  assert.equal(m.progressText, "Step 3 of 3: Examine the 1541 page");
});

test("page: the path host sits in the intro and Begin is built once, as the primary button", () => {
  assert.match(html, /<div id="path" class="path"/);
  assert.ok(html.indexOf('id="path"') < html.indexOf('id="scroll"'), "the cue comes before the scroll");
  assert.equal([...render.matchAll(/"Begin with passage 1"/g)].length, 2, "one label constant plus one button text");
  assert.match(render, /id: "begin-btn", class: "btn btn-primary btn-begin"/);
  assert.match(render, /vm\.PATH_CUE/);
});

test("css: secondary routes are demoted until a selection, never removed", () => {
  const start = css.indexOf('body[data-selection="none"] .toolbar .actions .btn');
  assert.ok(start > 0);
  const block = css.slice(start, css.indexOf("}", start));
  for (const sel of [".toolbar .zoom .btn", ".toolbar .mode .btn", ".lumina-pick"]) assert.ok(block.includes(sel), sel);
  assert.doesNotMatch(block, /display:\s*none|visibility:\s*hidden|opacity:/, "still keyboard reachable and AA contrast");
  assert.match(block, /color:\s*var\(--muted\)/);
  assert.match(css, /\.btn-begin\s*{[^}]*font-size:\s*1\.3rem/);
});

test("render: the page records whether a passage is chosen for the demotion styles", () => {
  assert.match(render, /"data-selection", model\.chosen \? "chosen" : "none"/);
});

// ---------- 2. focus + live regions ----------

test("announcement: short status lines, never an answer", () => {
  const p = createProjectorState();
  assert.equal(announcement(p.getState()), "");
  p.select(3);
  assert.equal(announcement(p.getState()), "Passage 3 is lit. Reveal it, or Examine its sources.");
  p.reveal();
  assert.equal(announcement(p.getState()), "Passage 3 revealed");
  p.examine();
  assert.equal(announcement(p.getState()), "Passage 3 examined");
  p.compare({ mode: "layers", passage: 3, layerA: "latin1541", layerB: "modern" });
  assert.equal(announcement(p.getState()), "Comparison projected");
  p.enlarge("in");
  assert.equal(announcement(p.getState()), "", "the zoom output announces the size itself");
  p.select(99);
  assert.equal(announcement(p.getState()), UNKNOWN_PASSAGE);
  assert.equal(modeAnnouncement("deep"), "Deep study on");
  assert.equal(modeAnnouncement("everyday"), "Deep study off");
  for (const s of ["Passage 3 revealed", "Passage 3 examined", "Comparison projected"]) assert.ok(s.length < 40);
});

test("announcement: choosing another passage while a view is open names that view", () => {
  const p = createProjectorState();
  p.select(1);
  p.reveal();
  p.select(5);
  assert.equal(announcement(p.getState()), "Passage 5 revealed");
  p.examine();
  p.select(6);
  assert.equal(announcement(p.getState()), "Passage 6 examined");
});

test("no giant live regions: the stage and the LUMINA answer are not aria-live", () => {
  assert.doesNotMatch(html, /id="stage"[^>]*aria-live/);
  assert.doesNotMatch(luminaPanel, /aria-live|aria-atomic/);
  assert.doesNotMatch(readRepoFile("src/lumina/lumina.mjs"), /aria-live/);
  assert.match(html, /id="projector-status" class="status" role="status" aria-live="polite"/);
  const liveInHtml = [...html.matchAll(/aria-live="/g)].length;
  assert.equal(liveInHtml, 2, "only the status line and the zoom output");
});

test("render: reveal, examine and compare move focus to the view heading; Deep study does too", () => {
  assert.match(render, /FOCUS_ACTIONS = new Set\(\["reveal", "examine", "compare"\]\)/);
  assert.match(render, /focus && s\.status === "ok" && FOCUS_ACTIONS\.has\(s\.lastAction\)/);
  assert.match(render, /doc\.getElementById\("view-heading"\)\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(render, /vm\.modeAnnouncement\(next\)/);
  assert.match(render, /function viewHeading[^]*?id: "view-heading", class: `[^`]*`\.trim\(\), tabindex: "-1"/, "every view heading is built by viewHeading() with tabindex -1");
  for (const fn of ["hologramNode", "examineNode", "compareNode"]) {
    const body = render.slice(render.indexOf(`function ${fn}(`), render.indexOf("\n}\n", render.indexOf(`function ${fn}(`)));
    assert.match(body, /viewHeading\(/, fn);
  }
});

test("credits dialog: focus goes to its heading (tabindex -1), status is short, close announces and returns focus", () => {
  const announced = [];
  const panel = createCreditsPanel(realTablet(), realAllowList(), { announce: (m) => announced.push(m) });
  const opener = document.createElement("button");
  opener.focus();
  panel.open(opener);
  const heading = find(panel.element, "h2[id=credits-heading]");
  assert.equal(heading.getAttribute("tabindex"), "-1");
  assert.equal(document.activeElement, heading);
  assert.equal(find(panel.element, "p[role=status]").textContent, CREDITS_OPENED);
  fire(panel.element, "keydown", { key: "Escape" });
  assert.deepEqual(announced, [CREDITS_CLOSED]);
  assert.equal(document.activeElement, opener);
  assert.equal(find(panel.element, "p[role=status]").textContent, "");
});

// ---------- 3. mobile 375px ----------

test("page: Jump to LUMINA exists, starts hidden, shows only below the two-column breakpoint", () => {
  assert.match(html, /<a id="jump-lumina" class="jump-link" href="#lumina-mount" hidden>Jump to LUMINA<\/a>/);
  assert.match(css, /\.jump-link\s*{[^}]*display:\s*none/);
  assert.match(css, /@media \(max-width: 1099px\)\s*{\s*\.jump-link:not\(\[hidden\]\)\s*{\s*display:\s*flex/);
  assert.match(render, /askLumina\(\)/);
  assert.match(render, /setHidden\(nodes\.jump, !model\.chosen\)/);
});

test("css: toolbar wraps and nothing can scroll the page sideways at narrow widths", () => {
  assert.match(css, /\.toolbar\s*{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.tool-group\s*{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /body\s*{[^}]*overflow-x:\s*hidden/);
  assert.match(css, /@media \(max-width: 480px\)[\s\S]*\.tool-group\.actions\s*{\s*width:\s*100%/);
  assert.match(css, /\.path-progress\s*{[^}]*flex-wrap:\s*wrap/);
});
