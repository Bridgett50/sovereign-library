import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createProvenancePanel, EMPTY_PROMPT } from "../src/provenance/provenance-panel.mjs";
import { createCreditsPanel } from "../src/credits/credits-panel.mjs";
import { mountProvenance } from "../src/provenance/mount.mjs";
import { installFakeDom, findAll, find, fire } from "./fixtures/fake-dom.mjs";
import { realAllowList, realTablet } from "./fixtures/repo.mjs";

after(installFakeDom());

const allowList = realAllowList();
const tabletData = realTablet();
const OFFLINE = "The candle flickered and a page didn't load. Refresh and I'll relight it.";
const UNKNOWN = "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15.";

function provenance() {
  const host = document.createElement("div");
  const panel = createProvenancePanel(host, { tabletData, allowList });
  return { host, panel };
}

test("empty state asks for a passage from 1 to 15", () => {
  const { host } = provenance();
  assert.equal(EMPTY_PROMPT, "Select a passage from 1 to 15 to see its provenance.");
  assert.equal(find(host, "p.prompt").textContent, EMPTY_PROMPT);
});

test("showEmptyPrompt returns to the prompt after a passage was shown", () => {
  const { host, panel } = provenance();
  panel.show(3);
  assert.equal(findAll(host, "p.prompt").length, 0);
  panel.showEmptyPrompt();
  assert.equal(find(host, "p.prompt").textContent, EMPTY_PROMPT);
  assert.equal(findAll(host, ".layer-entry").length, 0);
});

test("an unknown passage shows the ghost message and no layers", () => {
  const { host, panel } = provenance();
  panel.show(16);
  assert.equal(find(host, "p.ghost").textContent, UNKNOWN);
  assert.equal(findAll(host, ".layer-entry").length, 0);
});

test("without data the panel shows the offline ghost message", () => {
  const host = document.createElement("div");
  createProvenancePanel(host).show(1);
  assert.equal(find(host, "p.ghost").textContent, OFFLINE);
});

test("the heading has an accessible name and labels the section", () => {
  const { host } = provenance();
  const h2 = find(host, "h2");
  assert.equal(h2.textContent, "Provenance");
  assert.equal(find(host, "section.provenance-panel").getAttribute("aria-labelledby"), h2.getAttribute("id"));
});

test("only the contemplative reading carries the words 'modern reading'", () => {
  const { host, panel } = provenance();
  panel.show(3);
  const notes = findAll(host, "li.note");
  const marked = notes.filter((li) => li.textContent.includes("modern reading"));
  assert.equal(marked.length, 1);
  assert.match(marked[0].textContent, /Contemplative/);
  assert.equal(findAll(marked[0], "span.label")[0].textContent, "Interpretation");
  // Passage 3 also shows the "mediation" Translation note; passage 2 the "As above, so below" one.
  assert.ok(notes.some((li) => findAll(li, "span.label")[0].textContent === "Translation note" && /mediation/.test(li.textContent)));
  panel.show(2);
  const two = findAll(host, "li.note");
  assert.ok(two.some((li) => findAll(li, "span.label")[0].textContent === "Documented" && /as above, so below/i.test(li.textContent)));
});

test("provenance entries show the modern disclosure and the verified-at link", () => {
  const { host, panel } = provenance();
  panel.show(1);
  const modern = find(host, ".layer-entry[data-layer=modern]");
  assert.match(modern.textContent, /Modern rendering \(original to this project\)/);
  assert.match(modern.textContent, /Nov 6, 2026/);
  const petreius = find(host, ".layer-entry[data-layer=latin1541]");
  assert.equal(find(petreius, "a").getAttribute("href"), allowList.sources[0].whereVerified);
  assert.equal(find(modern, "a"), null, "'this repo' is plain text");
});

function credits() {
  const opener = document.createElement("button");
  document.body.appendChild(opener);
  const panel = createCreditsPanel(tabletData, allowList);
  document.body.appendChild(panel.element);
  return { opener, panel };
}

test("credits captions: Petreius and Khunrath sentences", () => {
  const { panel } = credits();
  const [petreius, khunrath] = findAll(panel.element, "figure");
  assert.match(petreius.textContent, /Wikimedia Commons, marked Public domain, source e-rara \(the Commons page does not name the holding library\)/);
  assert.match(petreius.textContent, /signature "Z" and the catchword "Hortula="/);
  assert.match(petreius.textContent, /stops at the end of the tablet/);
  assert.match(khunrath.textContent, /Context image only/);
  assert.match(khunrath.textContent, /Houghton Library/);
  assert.match(khunrath.textContent, /Public domain in the United States \(per Houghton Library, via Wikimedia Commons\)/);
  assert.match(khunrath.textContent, /Typ 620\.09\.482, Houghton Library, Harvard University/);
  assert.match(find(petreius, "img").getAttribute("alt"), /Tabula Smaragdina/);
});

test("a failed image shows the offline message and keeps the caption", () => {
  const { panel } = credits();
  const figure = findAll(panel.element, "figure")[0];
  const img = find(figure, "img");
  fire(img, "error");
  fire(img, "error");
  assert.equal(img.hasAttribute("hidden"), true);
  const msgs = findAll(figure, "p.image-error");
  assert.equal(msgs.length, 1);
  assert.equal(msgs[0].textContent, OFFLINE);
  assert.match(find(figure, "figcaption").textContent, /Credit: Wikimedia Commons/);
});

test("the credits dialog has an accessible name and starts hidden", () => {
  const { panel } = credits();
  assert.equal(panel.element.getAttribute("role"), "dialog");
  assert.equal(panel.element.hasAttribute("hidden"), true);
  const labelId = panel.element.getAttribute("aria-labelledby");
  assert.equal(find(panel.element, `h2[id=${labelId}]`).textContent, "Image credits");
});

test("open moves focus in, Tab is trapped, Escape closes and returns focus", () => {
  const { opener, panel } = credits();
  opener.focus();
  panel.open(opener);
  assert.equal(panel.element.hasAttribute("hidden"), false);
  const close = find(panel.element, "button");
  assert.equal(document.activeElement, find(panel.element, "h2[id=credits-heading]"), "focus lands on the dialog heading");

  const focusables = [close, ...findAll(panel.element, "a[href]")];
  const last = focusables.at(-1);
  last.focus();
  const tab = fire(panel.element, "keydown", { key: "Tab" });
  assert.equal(tab.defaultPrevented, true);
  assert.equal(document.activeElement, close, "Tab from the last element wraps to the first");

  const back = fire(panel.element, "keydown", { key: "Tab", shiftKey: true });
  assert.equal(back.defaultPrevented, true);
  assert.equal(document.activeElement, last, "Shift+Tab from the first element wraps to the last");

  fire(panel.element, "keydown", { key: "Escape" });
  assert.equal(panel.element.hasAttribute("hidden"), true);
  assert.equal(document.activeElement, opener);
});

test("the close button closes and returns focus to the opener", () => {
  const { opener, panel } = credits();
  panel.open(opener);
  fire(find(panel.element, "button"), "click");
  assert.equal(panel.element.hasAttribute("hidden"), true);
  assert.equal(document.activeElement, opener);
});

test("mountProvenance fetches both files, wires the Credits button and returns both panels", async () => {
  const realFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (url) => {
    seen.push(url);
    return { ok: true, json: async () => (url.includes("tablet") ? tabletData : allowList) };
  };
  try {
    const host = document.createElement("div");
    const button = document.createElement("button");
    const mounted = await mountProvenance({ provenanceHost: host, creditsButton: button, tabletUrl: "data/tablet.json", allowListUrl: "data/rights-allowlist.json" });
    assert.deepEqual(seen.sort(), ["data/rights-allowlist.json", "data/tablet.json"]);
    assert.equal(find(host, "p.prompt").textContent, EMPTY_PROMPT);
    mounted.provenancePanel.show(1, { deepStudy: true });
    assert.equal(findAll(host, ".layer-entry").length, 3);
    fire(button, "click");
    assert.equal(mounted.creditsPanel.element.hasAttribute("hidden"), false);
    fire(mounted.creditsPanel.element, "keydown", { key: "Escape" });
    assert.equal(document.activeElement, button);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("mountProvenance shows the offline ghost message when a fetch fails", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 404 });
  try {
    const host = document.createElement("div");
    const result = await mountProvenance({ provenanceHost: host, creditsButton: document.createElement("button"), tabletUrl: "a", allowListUrl: "b" });
    assert.equal(result, null);
    assert.equal(host.textContent, OFFLINE);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("the provenance body is not a live region (the short status line and focus move announce the view)", () => {
  const { host, panel } = provenance();
  const body = find(host, ".provenance-body");
  assert.equal(body.hasAttribute("aria-live"), false);
  panel.show(3);
  assert.equal(body.hasAttribute("aria-live"), false);
  assert.equal(findAll(host, "[aria-live]").length, 0);
});
