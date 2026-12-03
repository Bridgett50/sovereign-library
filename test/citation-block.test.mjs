// cite-and-link Requirements 5.1, 5.2, 6.1 to 6.4, 7.2: the Citation_Panel inside the provenance panel.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createCitationBlock } from "../src/provenance/citation-block.mjs";
import { createProvenancePanel } from "../src/provenance/provenance-panel.mjs";
import { buildCitation } from "../src/provenance/citation-model.mjs";
import { formatDeepLink } from "../src/projector/deep-link.mjs";
import { installFakeDom, find, findAll, fire, walk } from "./fixtures/fake-dom.mjs";
import { readRepoFile, realAllowList, realTablet } from "./fixtures/repo.mjs";

const restore = installFakeDom();
after(restore);

// The fake DOM has no select(); record it so the tests can see the text was selected.
const baseCreate = document.createElement;
document.createElement = (tag) => {
  const node = baseCreate(tag);
  node.select = function select() {
    this.selected = true;
  };
  return node;
};

const tabletData = realTablet();
const allowList = realAllowList();
const BASE = "https://example.org/library/index.html";
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup({ clipboard = "ok" } = {}) {
  const written = [];
  const said = [];
  const navigator =
    clipboard === "ok"
      ? { clipboard: { writeText: async (text) => void written.push(text) } }
      : clipboard === "reject"
        ? { clipboard: { writeText: () => Promise.reject(new Error("denied")) } }
        : {};
  const block = createCitationBlock({ tabletData, allowList, baseUrl: BASE, announce: (m) => said.push(m), win: { navigator } });
  return { block, written, said };
}

const entries = (block) => findAll(block.element, "p.citation-entry").map((p) => p.textContent);
const expected = (n, style) => buildCitation(n, style, { tabletData, allowList, deepLink: formatDeepLink(BASE, n) });
const radio = (block, value) => find(block.element, `input[value=${value}]`);
const choose = (block, value) => {
  for (const v of ["chicago", "mla"]) radio(block, v).checked = v === value;
  fire(radio(block, value), "change");
};

test("Req 5.1: Chicago is the default and the three entries come from buildCitation", () => {
  const { block } = setup();
  block.show(3);
  assert.equal(radio(block, "chicago").hasAttribute("checked"), true);
  assert.equal(radio(block, "mla").hasAttribute("checked"), false);
  assert.deepEqual(entries(block), expected(3, "chicago").lines.map((l) => l.text));
  assert.equal(entries(block).length, 3);
});

test("Req 5.2: choosing MLA changes all three entries and keeps the passage; Chicago brings them back", () => {
  const { block } = setup();
  block.show(9);
  const chicago = entries(block);
  choose(block, "mla");
  const mla = entries(block);
  assert.deepEqual(mla, expected(9, "mla").lines.map((l) => l.text));
  mla.forEach((text, i) => assert.notEqual(text, chicago[i]));
  assert.ok(mla[2].endsWith("#passage-9"));
  choose(block, "chicago");
  assert.deepEqual(entries(block), chicago);
});

test("a new passage keeps the chosen Style", () => {
  const { block } = setup();
  block.show(2);
  choose(block, "mla");
  block.show(11);
  assert.deepEqual(entries(block), expected(11, "mla").lines.map((l) => l.text));
});

test("every control has a visible label and an accessible name", () => {
  const { block } = setup();
  block.show(1);
  const legend = find(block.element, "legend");
  assert.ok(legend && legend.textContent.length > 0);
  assert.ok(find(block.element, "fieldset"));
  for (const input of findAll(block.element, "input")) {
    const label = findAll(block.element, "label").find((l) => l.getAttribute("for") === input.getAttribute("id"));
    assert.ok(label && label.textContent.trim().length > 0, `label for ${input.getAttribute("id")}`);
    assert.equal(input.getAttribute("type"), "radio");
  }
  const button = find(block.element, "button");
  assert.equal(button.getAttribute("type"), "button");
  assert.equal(button.textContent, "Copy citation");
  const area = find(block.element, "textarea");
  assert.ok(area.hasAttribute("readonly"));
  const areaLabel = findAll(block.element, "label").find((l) => l.getAttribute("for") === area.getAttribute("id"));
  assert.ok((areaLabel && areaLabel.textContent.length > 0) || area.getAttribute("aria-label"));
  assert.ok(block.element.getAttribute("aria-labelledby"));
  walk(block.element, (n) => assert.equal(n.getAttribute("tabindex"), null));
});

test("Req 6.3: Copy citation writes the three entries as plain text and announces 'Citation copied'", async () => {
  const { block, written, said } = setup();
  block.show(5);
  fire(find(block.element, "button"), "click");
  await tick();
  assert.deepEqual(written, [expected(5, "chicago").text]);
  assert.deepEqual(said, ["Citation copied"]);
  assert.equal(find(block.element, "textarea").selected, undefined);
  choose(block, "mla");
  fire(find(block.element, "button"), "click");
  await tick();
  assert.equal(written[1], expected(5, "mla").text);
  assert.equal(written[1].split("\n\n").length, 3);
});

test("Req 6.4: a rejecting or missing clipboard shows the labelled textarea, selected and focused, and says so", async () => {
  for (const clipboard of ["reject", "missing"]) {
    const { block, said } = setup({ clipboard });
    block.show(5);
    const area = find(block.element, "textarea");
    assert.ok(area.parentNode.hasAttribute("hidden") || area.hasAttribute("hidden"), "hidden until needed");
    fire(find(block.element, "button"), "click");
    await tick();
    assert.equal(area.value, expected(5, "chicago").text, clipboard);
    assert.equal(area.hasAttribute("hidden") || area.parentNode.hasAttribute("hidden"), false);
    assert.equal(area.selected, true);
    assert.equal(document.activeElement, area);
    assert.deepEqual(said, ["Copy the citation from the box"]);
  }
});

test("showing another passage hides a stale fallback box", async () => {
  const { block } = setup({ clipboard: "missing" });
  block.show(5);
  fire(find(block.element, "button"), "click");
  await tick();
  block.show(6);
  const area = find(block.element, "textarea");
  assert.ok(area.hasAttribute("hidden") || area.parentNode.hasAttribute("hidden"));
});

test("Req 5.1: nothing is written to storage, cookies, history or the URL", () => {
  const touched = [];
  const trap = (name) => new Proxy({}, { get: (_, key) => (touched.push(`${name}.${String(key)}`), () => null), set: (_, key) => (touched.push(`${name}.${String(key)}=`), true) });
  const saved = { localStorage: globalThis.localStorage, sessionStorage: globalThis.sessionStorage };
  globalThis.localStorage = trap("localStorage");
  globalThis.sessionStorage = trap("sessionStorage");
  try {
    const { block } = setup();
    block.show(4);
    choose(block, "mla");
    block.show(8);
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  }
  assert.deepEqual(touched, []);
  const src = readRepoFile("src/provenance/citation-block.mjs");
  assert.doesNotMatch(src, /localStorage|sessionStorage|cookie|history\.|location|modeStore|innerHTML/);
  assert.match(src, /from "\.\.\/shared\/dom\.mjs"/);
});

test("a data string is never parsed as markup", () => {
  const poisoned = structuredClone(tabletData);
  poisoned.passages[0].layers.latin1541.locator = "<img src=x onerror=alert(1)>";
  const block = createCitationBlock({ tabletData: poisoned, allowList, baseUrl: BASE, announce() {}, win: {} });
  block.show(1);
  const tags = [];
  walk(block.element, (n) => tags.push(n.tagName));
  assert.ok(!tags.includes("IMG"));
  assert.ok(entries(block)[0].includes("<img src=x onerror=alert(1)>"));
});

// ---------- inside the provenance panel (Req 6.1) ----------

const serialize = (node) => (node.tagName ? `<${node.tagName}>${node.childNodes.map(serialize).join("")}` : node.textContent);
const inPanel = (opts) => {
  const host = document.createElement("div");
  const panel = createProvenancePanel(host, { tabletData, allowList }, opts);
  return { host, panel };
};

test("Req 6.1: the block appears after the layer list in both reading modes, with identical content", () => {
  const { block } = setup();
  const { host, panel } = inPanel({ citationBlock: block });
  const seen = [];
  for (const deepStudy of [false, true]) {
    panel.show(3, { deepStudy });
    const blocks = findAll(host, "section.citation-block");
    assert.equal(blocks.length, 1);
    const body = find(host, "div.provenance-body");
    const tags = body.children.map((c) => c.getAttribute("class") ?? c.tagName);
    assert.ok(tags.indexOf("citation-block") === tags.indexOf("layers") + 1, tags.join());
    seen.push(entries(block));
  }
  assert.deepEqual(seen[0], seen[1]);
  assert.equal(seen[0].length, 3);
});

test("the provenance panel follows the passage it is asked to show", () => {
  const { block } = setup();
  const { panel } = inPanel({ citationBlock: block });
  panel.show(12);
  assert.ok(entries(block)[2].endsWith("#passage-12"));
  panel.show(2);
  assert.ok(entries(block)[2].endsWith("#passage-2"));
});

test("a bad passage number shows the ghost message and no block", () => {
  const { block } = setup();
  const { host, panel } = inPanel({ citationBlock: block });
  panel.show(99);
  assert.equal(findAll(host, "section.citation-block").length, 0);
  assert.ok(find(host, "p.ghost"));
});

test("without a block the panel renders exactly as before, and the block adds nothing else", () => {
  const plain = inPanel();
  const empty = inPanel({});
  plain.panel.show(7, { deepStudy: true });
  empty.panel.show(7, { deepStudy: true });
  assert.equal(serialize(plain.host), serialize(empty.host));
  assert.equal(findAll(plain.host, "section.citation-block").length, 0);

  const { block } = setup();
  const withBlock = inPanel({ citationBlock: block });
  withBlock.panel.show(7, { deepStudy: true });
  const blockNode = find(withBlock.host, "section.citation-block");
  blockNode.parentNode.childNodes.splice(blockNode.parentNode.childNodes.indexOf(blockNode), 1);
  assert.equal(serialize(withBlock.host), serialize(plain.host));
});
