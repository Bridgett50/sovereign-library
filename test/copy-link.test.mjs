// cite-and-link Requirements 3.2 to 3.4, 6.5, 6.6: the toolbar's Copy link control, with a fake navigator.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createCopyLink, LABELS } from "../src/projector/render.mjs";
import { formatDeepLink } from "../src/projector/deep-link.mjs";
import { installFakeDom, find, fire } from "./fixtures/fake-dom.mjs";
import { readRepoFile } from "./fixtures/repo.mjs";

after(installFakeDom());

const baseCreate = document.createElement;
document.createElement = (tag) => {
  const node = baseCreate(tag);
  node.select = function select() {
    this.selected = true;
  };
  return node;
};

const BASE = "https://example.org/shelf/index.html?lang=en";
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(clipboard = "ok") {
  const written = [];
  const navigator =
    clipboard === "ok"
      ? { clipboard: { writeText: async (text) => void written.push(text) } }
      : clipboard === "reject"
        ? { clipboard: { writeText: () => Promise.reject(new Error("denied")) } }
        : {};
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  const control = createCopyLink({ win: { navigator }, baseUrl: BASE, announce: (m) => (status.textContent = m) });
  return { control, written, status, button: find(control.group, "button"), box: find(control.group, "input"), reason: find(control.group, "span.visually-hidden") };
}
const state = (selectedPassage) => ({ selectedPassage });

test("Req 3.4: with nothing selected the button is disabled and its accessible description gives the reason", () => {
  const { control, button, reason } = setup();
  control.update(state(null));
  assert.ok(button.hasAttribute("disabled"));
  assert.equal(button.getAttribute("aria-describedby"), reason.getAttribute("id"));
  assert.match(reason.textContent, /select a passage/i);
  assert.ok(reason.getAttribute("class").includes("visually-hidden"));
});

test("selecting a passage enables the button and drops the stale reason; deselecting restores both", () => {
  const { control, button } = setup();
  control.update(state(4));
  assert.equal(button.hasAttribute("disabled"), false);
  assert.equal(button.getAttribute("aria-describedby"), null);
  control.update(state(null));
  assert.ok(button.hasAttribute("disabled"));
  assert.ok(button.getAttribute("aria-describedby"));
});

test("the button has visible text and an accessible name that starts with it", () => {
  const { button } = setup();
  assert.equal(button.textContent, "Copy link");
  assert.equal(button.getAttribute("type"), "button");
  assert.ok(button.getAttribute("aria-label").startsWith(button.textContent));
  assert.equal(button.getAttribute("aria-label"), LABELS.copyLink);
});

test("Req 3.2: activating it with passage N selected copies exactly the deep link and says 'Link copied'", async () => {
  for (const n of [1, 7, 15]) {
    const { control, written, status, button, box } = setup();
    control.update(state(n));
    fire(button, "click");
    await tick();
    assert.deepEqual(written, [formatDeepLink(BASE, n)]);
    assert.equal(status.textContent, "Link copied");
    assert.equal(status.getAttribute("aria-live"), "polite");
    assert.ok(box.hasAttribute("hidden"));
  }
});

test("Req 3.3: a missing or rejecting clipboard shows the link in a labelled read-only box, selected and focused", async () => {
  for (const clipboard of ["missing", "reject"]) {
    const { control, status, button, box } = setup(clipboard);
    assert.ok(box.hasAttribute("hidden"), "hidden until needed");
    control.update(state(11));
    fire(button, "click");
    await tick();
    assert.equal(box.value, formatDeepLink(BASE, 11), clipboard);
    assert.equal(box.getAttribute("readonly"), "");
    assert.ok(box.getAttribute("aria-label").length > 3);
    assert.equal(box.hasAttribute("hidden"), false);
    assert.equal(box.selected, true);
    assert.equal(document.activeElement, box);
    assert.equal(status.textContent, "Copy the link from the box");
  }
});

test("a click while nothing is selected does nothing", async () => {
  const { control, written, status, button, box } = setup();
  control.update(state(null));
  fire(button, "click");
  await tick();
  assert.deepEqual(written, []);
  assert.equal(status.textContent, "");
  assert.ok(box.hasAttribute("hidden"));
});

test("changing the selection hides a stale fallback box", async () => {
  const { control, button, box } = setup("missing");
  control.update(state(3));
  fire(button, "click");
  await tick();
  assert.equal(box.hasAttribute("hidden"), false);
  control.update(state(5));
  assert.ok(box.hasAttribute("hidden"));
});

test("the control reads no global state and builds no markup from strings", () => {
  const src = readRepoFile("src/projector/render.mjs");
  const block = src.slice(src.indexOf("export function createCopyLink"), src.indexOf("// ---------- the whole shelf"));
  assert.ok(block.length > 100);
  assert.doesNotMatch(block, /\bnavigator\b|\blocation\b|localStorage|innerHTML|fetch\(/);
});

test("Req 6.5, 6.6: the CSS gives the link control 44px targets, no overflow and no transition under reduced motion", () => {
  const css = readRepoFile("styles/library.css");
  assert.match(css, /\.copy-link-box\s*{[^}]*min-height:\s*var\(--touch-target-min\)/);
  assert.match(css, /\.copy-link-box\s*{[^}]*max-width:\s*100%/);
  assert.match(css, /\.tool-group\.link\s*{[^}]*min-width:\s*0/);
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\.copy-link[^{]*{[^}]*transition:\s*none/);
  assert.match(reduced, /\.citation-copy[^{]*{[^}]*transition:\s*none/);
  assert.doesNotMatch(css.slice(css.indexOf("/* ---------- Citation block"), css.indexOf("/* ---------- small screens")), /outline:\s*none/);
});
