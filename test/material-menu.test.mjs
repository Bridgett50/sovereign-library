// The left menu is honest: only the papyrus is on the shelf, so Parchment and Scroll say "coming" and change nothing else.
import test from "node:test";
import assert from "node:assert/strict";
import { wireMaterialMenu, MATERIAL_NOTES } from "../src/shared/material-menu.mjs";

function fakeMenu() {
  const mk = (material) => {
    const attrs = { "aria-pressed": String(material === "papyrus") };
    return { dataset: { material }, attrs, setAttribute: (k, v) => (attrs[k] = v), toggleAttribute: (k, on) => (attrs[k] = on) };
  };
  const items = ["papyrus", "parchment", "scroll"].map(mk);
  const note = { hidden: true, textContent: "" };
  const root = {
    querySelector: () => note,
    querySelectorAll: () => items,
    contains: () => true,
    addEventListener: (_t, fn) => (root.fire = fn),
  };
  return { root, items, note };
}

test("choosing Parchment or Scroll shows the honest note and keeps the papyrus pressed", () => {
  const { root, items, note } = fakeMenu();
  const menu = wireMaterialMenu(root);
  menu.choose("parchment");
  assert.equal(note.textContent, MATERIAL_NOTES.parchment);
  assert.equal(note.hidden, false);
  assert.equal(items[0].attrs["aria-pressed"], "true");
  assert.equal(items[1].attrs["aria-pressed"], "false");
  menu.choose("scroll");
  assert.equal(note.textContent, MATERIAL_NOTES.scroll);
  menu.choose("papyrus");
  assert.equal(note.hidden, true);
  assert.match(MATERIAL_NOTES.scroll, /coming to the shelf/);
});

test("a click on a menu button routes through the same choice", () => {
  const { root, note } = fakeMenu();
  wireMaterialMenu(root);
  root.fire({ target: { closest: () => ({ dataset: { material: "scroll" } }) } });
  assert.equal(note.textContent, MATERIAL_NOTES.scroll);
});
