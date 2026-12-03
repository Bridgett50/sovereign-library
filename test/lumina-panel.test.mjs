// lumina-guide: render model (pure), DOM panel under the fake DOM, wiring, and static checks.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { installFakeDom, findAll, find, fire, walk } from "./fixtures/fake-dom.mjs";
import { realTablet, realAllowList, readRepoFile } from "./fixtures/repo.mjs";
import { createProjectorState } from "../src/projector/projector-state.mjs";
import { createModeStore } from "../src/projector/mode-store.mjs";
import { explain, explore, compareLayers, factVsSpeculation, makeGhostError, GHOST_ERRORS, ABOUT_TEXT, TRUTH_NOTE_TAG } from "../src/lumina/lumina.mjs";
import {
  toRenderModel, aboutPanelRenderModel, composeResponse, createLuminaPanel, renderModelNode, ERROR_TYPES, IDLE_LINE, ACTION_BUTTONS, LUMINA_LABELS,
} from "../src/lumina/lumina-panel.mjs";

const restore = installFakeDom();
after(restore);

const tablet = realTablet();
const allowList = realAllowList();

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
}

function setup({ reducedMotion = false } = {}) {
  const projector = createProjectorState();
  const modeStore = createModeStore(memoryStorage());
  const calls = { compare: 0 };
  const panel = createLuminaPanel({ projector, modeStore, tabletData: tablet, allowList, reducedMotion, requestCompare: () => calls.compare++ });
  const text = () => panel.element.textContent;
  const button = (label) => findAll(panel.element, "button").find((b) => b.textContent === label);
  return { projector, modeStore, panel, calls, text, button };
}

// ---------- render model ----------

test("render model: polite live region, a visible text label on every content item, ghost errors flagged", () => {
  const responses = [
    explain(tablet, allowList, 3),
    explore(tablet, allowList, 3),
    factVsSpeculation(tablet, allowList, 3),
    compareLayers(tablet, allowList, 3, "latin1541", "newtonNote"),
  ];
  for (const r of responses) {
    const m = toRenderModel(r);
    assert.equal(m.ariaLive, "off");
    assert.equal(m.isError, false);
    assert.ok(m.items.length > 0);
    for (const item of m.items) assert.equal(typeof item.labelText, "string");
    if (m.sections) for (const s of m.sections) for (const item of s.items) assert.equal(typeof item.labelText, "string");
  }
  assert.equal(ERROR_TYPES.length, 4);
  for (const type of ERROR_TYPES) {
    const m = toRenderModel(makeGhostError(type));
    assert.equal(m.ariaLive, "off");
    assert.equal(m.isError, true);
    assert.equal(m.openingLine, null);
    assert.equal(m.items[0].text, GHOST_ERRORS[type]);
  }
  const about = aboutPanelRenderModel();
  assert.equal(about.items[0].text, ABOUT_TEXT);
  assert.equal(about.ariaLive, "off");
});

test("render model: reduced motion switches the entrance animation off", () => {
  assert.equal(toRenderModel(explain(tablet, allowList, 1), { reducedMotion: true }).animate, false);
  assert.equal(toRenderModel(explain(tablet, allowList, 1)).animate, true);
  const node = renderModelNode(toRenderModel(explain(tablet, allowList, 1), { reducedMotion: true }));
  assert.doesNotMatch(node.getAttribute("class"), /lumina-enter/);
});

test("composeResponse maps projector state and action to the right engine call", () => {
  const s = { selectedPassage: 3, compare: null };
  assert.equal(composeResponse({ tabletData: tablet, allowList, state: s, action: "explain", mode: "everyday" }).type, "explain");
  assert.equal(composeResponse({ tabletData: tablet, allowList, state: s, action: "explore", mode: "everyday" }).type, "explore");
  assert.equal(composeResponse({ tabletData: tablet, allowList, state: s, action: "factVsSpeculation", mode: "deep" }).mode, "deep");
  assert.equal(composeResponse({ tabletData: tablet, allowList, state: s, action: "compare", mode: "everyday" }).type, "emptyCompareError");
  assert.equal(composeResponse({ tabletData: tablet, allowList, state: { selectedPassage: null, compare: null }, action: "explain", mode: "everyday" }), null);
  const layers = { mode: "layers", targets: [{ passage: 3, layer: "latin1541" }, { passage: 3, layer: "newtonNote" }] };
  const c = composeResponse({ tabletData: tablet, allowList, state: { selectedPassage: 3, compare: layers }, action: "compare", mode: "deep" });
  assert.equal(c.type, "compare");
  assert.match(c.heading, /Passage 3/);
  const passages = { mode: "passages", targets: [{ passage: 2, layer: "modern" }, { passage: 5, layer: "modern" }] };
  const d = composeResponse({ tabletData: tablet, allowList, state: { selectedPassage: null, compare: passages }, action: "compare", mode: "everyday" });
  assert.equal(d.type, "compare");
  assert.equal(d.statements.filter((x) => x.layerKey === "modern").length, 2);
  assert.equal(composeResponse({ tabletData: tablet, allowList, state: s, action: "explain", mode: "everyday", assetUnavailable: true }).type, "offlineAssetError");
});

// ---------- the panel in the (fake) DOM ----------

test("before any selection LUMINA is idle, offers the two truth notes, and the About disclosure needs no passage", () => {
  const { panel, text, button, projector } = setup();
  assert.match(text(), new RegExp(IDLE_LINE.slice(0, 30)));
  assert.equal(find(panel.element, ".lumina-actions").hasAttribute("hidden"), true);
  const picks = findAll(panel.element, "button.lumina-pick");
  assert.equal(picks.length, 2);
  assert.match(picks[0].getAttribute("aria-label"), /^Passage 2/);
  assert.match(picks[1].getAttribute("aria-label"), /^Passage 3/);

  const about = button("About");
  const box = findAll(panel.element, "div.lumina-about")[0];
  assert.equal(box.hasAttribute("hidden"), true);
  fire(about, "click");
  assert.equal(box.hasAttribute("hidden"), false);
  assert.equal(about.getAttribute("aria-expanded"), "true");
  assert.ok(box.textContent.includes(ABOUT_TEXT));
  fire(about, "click");
  assert.equal(box.hasAttribute("hidden"), true);

  fire(picks[1], "click");
  const s = projector.getState();
  assert.equal(s.selectedPassage, 3);
  assert.equal(s.revealed, true);
});

test("selecting passage 3 makes LUMINA explain and feature the Documented truth note with its sources", () => {
  const { projector, panel, text } = setup();
  projector.select(3);
  const body = find(panel.element, ".lumina-body");
  assert.equal(body.hasAttribute("aria-live"), false, "the LUMINA answer is not a live region");
  assert.equal(body.hasAttribute("aria-atomic"), false);
  assert.match(text(), /Passage 3 of 15/);
  const card = findAll(panel.element, "section.truth-note");
  assert.equal(card.length, 1);
  assert.match(card[0].getAttribute("aria-label"), /^Truth note: Meditation or mediation\?/);
  const t = card[0].textContent;
  assert.ok(t.includes("Documented") && t.includes(TRUTH_NOTE_TAG));
  assert.ok(t.includes("Also a translation note"));
  assert.ok(t.includes("“meditatione”") && t.includes("“mediation”"));
  assert.ok(t.includes("Source: De Alchemia (Petreius, 1541), Keynes MS 28 (Newton)") && !t.includes("petreius-1541"));
  assert.ok(find(card[0], "span.label").textContent === "Documented");
  assert.ok(text().includes("Modern rendering (original to this project)"));
  assert.equal(find(panel.element, ".lumina-actions").hasAttribute("hidden"), false);
  assert.equal(panel.getAction(), "explain");
  // everyday: the 1541 Latin line is deep-study only, so only the one-word Newton evidence shows
  assert.equal(findAll(card[0], "q.ev-quote").length, 1);
});

test("passage 2 truth note, and deep study adds the 1541 Latin with its locator and citations", () => {
  const { projector, panel, modeStore, text } = setup();
  projector.select(2);
  const card = find(panel.element, "section.truth-note");
  assert.ok(card.textContent.includes("“As above, so below” is not in the text."));
  assert.ok(card.textContent.includes("what is below is like what is above"));
  assert.equal(findAll(card, "q.ev-quote").length, 0);
  modeStore.setMode("deep");
  panel.refresh();
  const deepCard = find(panel.element, "section.truth-note");
  assert.equal(findAll(deepCard, "q.ev-quote").length, 1);
  assert.ok(deepCard.textContent.includes("p. 363 · De Alchemia (Petreius, 1541)"));
  assert.ok(findAll(deepCard, "p.item-citation").length === 2);
  assert.ok(text().includes("Citation:"));
  assert.ok(findAll(panel.element, "span.item-text").some((n) => n.getAttribute("lang") === "la"));
});

test("Explore, Fact vs speculation and Compare are optional steps from the same passage", () => {
  const { projector, panel, button, text, calls } = setup();
  projector.select(3);
  assert.deepEqual(ACTION_BUTTONS.map((b) => b.text), ["Explain", "Explore meanings", "Fact vs speculation", "Compare"]);
  for (const b of ACTION_BUTTONS) {
    const node = button(b.text);
    assert.ok(node.getAttribute("aria-label").startsWith(b.text), `label in name: ${b.text}`);
    assert.equal(node.getAttribute("type"), "button");
  }
  fire(button("Explore meanings"), "click");
  assert.equal(button("Explore meanings").getAttribute("aria-pressed"), "true");
  assert.equal(button("Explain").getAttribute("aria-pressed"), "false");
  const items = findAll(panel.element, "li.lumina-item");
  assert.ok(items.length >= 3);
  assert.ok(items.every((li) => find(li, "span.label").textContent === "Interpretation"));
  assert.ok(text().includes("modern reading"));
  assert.equal(findAll(panel.element, "section.truth-note").length, 0, "Explore is interpretation-only");

  fire(button("Fact vs speculation"), "click");
  const sections = findAll(panel.element, "section.lumina-section");
  assert.deepEqual(sections.map((s) => s.getAttribute("data-section")), ["documented", "translationNote", "interpretation"]);
  assert.equal(findAll(sections[0], "section.truth-note").length, 1, "truth note leads the Documented section");
  assert.ok(sections[1].textContent.includes("adaptione"));
  assert.ok(sections[2].textContent.includes("Interpretation"));

  // Compare with nothing chosen: LUMINA's ghost line, and the projector's compare form opens.
  fire(button("Compare"), "click");
  assert.ok(text().includes(GHOST_ERRORS.emptyCompareError));
  assert.equal(calls.compare, 1);

  projector.compare({ mode: "layers", passage: 3, layerA: "latin1541", layerB: "newtonNote" });
  assert.equal(panel.getAction(), "compare");
  assert.ok(text().includes("Passage 3: Latin, as printed in 1541 and Newton's manuscript, in our words"));
  assert.equal(findAll(panel.element, "section.truth-note").length, 1);

  projector.select(4);
  assert.equal(panel.getAction(), "explain", "a new passage returns to the plain explanation");
});

test("rejections and asset failures are answered in LUMINA's voice, then cleared by the next good action", () => {
  const { projector, panel, text } = setup();
  projector.select(99);
  assert.ok(text().includes(GHOST_ERRORS.unknownPassageError));
  projector.select(5);
  assert.ok(!text().includes(GHOST_ERRORS.unknownPassageError));
  projector.compare({ mode: "layers", passage: 5, layerA: "modern", layerB: "modern" });
  assert.ok(text().includes(GHOST_ERRORS.emptyCompareError));
  panel.setAssetUnavailable();
  assert.ok(text().includes(GHOST_ERRORS.offlineAssetError));
  assert.equal(findAll(panel.element, "li.lumina-item").length, 0);
  projector.select(6);
  assert.ok(!text().includes(GHOST_ERRORS.offlineAssetError));
});

test("zooming or revealing does not repaint (so a screen reader is not re-announced)", () => {
  const { projector, panel } = setup();
  projector.select(3);
  const first = find(panel.element, ".lumina-response");
  projector.reveal();
  projector.enlarge("in");
  assert.equal(find(panel.element, ".lumina-response"), first);
});

test("no markup is ever built from a string, and nothing in the panel reaches the network", () => {
  const { projector, panel } = setup();
  projector.select(3);
  walk(panel.element, (n) => assert.ok(!/^(SCRIPT|IFRAME|STYLE)$/.test(n.tagName)));
  for (const file of ["src/lumina/lumina-panel.mjs", "src/lumina/lumina.mjs", "src/lumina/boot.mjs"]) {
    const src = readRepoFile(file).replace(/\/\/.*$/gm, "");
    for (const re of [/innerHTML/, /outerHTML/, /insertAdjacentHTML/, /\bfetch\s*\(/, /XMLHttpRequest/, /\beval\s*\(/, /new Function/, /process\.env/, /https?:\/\//]) {
      assert.doesNotMatch(src, re, `${file}: ${re}`);
    }
    for (const [, spec] of src.matchAll(/^import .* from "([^"]+)"/gm)) assert.match(spec, /^\.\.?\//, `${file}: bare import ${spec}`);
  }
  assert.match(LUMINA_LABELS.quickPick(3, "x"), /^Passage 3/);
});

// ---------- page wiring and style ----------

test("the page loads LUMINA through main.mjs and the placeholder no longer claims she is 'still lighting her lamp'", () => {
  const html = readRepoFile("index.html");
  const main = readRepoFile("src/main.mjs");
  assert.match(main, /import "\.\/lumina\/boot\.mjs"/);
  assert.doesNotMatch(html, /still lighting her lamp/);
  assert.match(html, /id="lumina-mount"[^>]*aria-label="LUMINA/);
  assert.match(html, /mock guide/i);
  const boot = readRepoFile("src/lumina/boot.mjs");
  assert.match(boot, /shelfReady/);
  assert.match(boot, /EVENTS\.mode/);
  assert.match(boot, /EVENTS\.assetError/);
  assert.match(boot, /EVENTS\.dataLoadError/);
});

test("the stylesheet styles the truth note and switches its glow off for reduced motion", () => {
  const css = readRepoFile("styles/library.css");
  assert.match(css, /\.truth-note\s*{/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.truth-note[\s\S]*animation: none !important/);
  assert.match(css, /\.reduced-motion \.truth-note/);
  assert.doesNotMatch(css, /@import|url\(\s*["']?\s*(https?:)?\/\//i);
});

test("each selected scroll row offers 'Ask LUMINA', which selects the passage and moves focus to the guide", async () => {
  const { LABELS } = await import("../src/projector/render.mjs");
  assert.equal(LABELS.rowLumina(3), "Ask LUMINA about passage 3");
  const render = readRepoFile("src/projector/render.mjs");
  assert.match(render, /text: "Ask LUMINA"/);
  assert.match(render, /which === "lumina"/);
  assert.match(render, /getElementById\("lumina-title"\)/);
  assert.match(readRepoFile("src/lumina/lumina-panel.mjs"), /id: "lumina-title", tabindex: "-1"/);
});
