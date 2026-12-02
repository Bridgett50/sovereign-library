import test from "node:test";
import assert from "node:assert/strict";
import { createModeStore, STORAGE_KEY, DEFAULT_MODE } from "../src/projector/mode-store.mjs";

function fakeStorage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), map };
}

test("defaults to everyday when nothing is stored", () => {
  assert.equal(DEFAULT_MODE, "everyday");
  assert.equal(createModeStore(fakeStorage()).getMode(), "everyday");
  assert.equal(createModeStore(null).getMode(), "everyday");
});

test("a chosen mode persists to a second store sharing the same storage", () => {
  const storage = fakeStorage();
  createModeStore(storage).setMode("deep");
  assert.equal(storage.map.get(STORAGE_KEY), "deep");
  assert.equal(createModeStore(storage).getMode(), "deep");
  createModeStore(storage).setMode("everyday");
  assert.equal(createModeStore(storage).getMode(), "everyday");
});

test("unknown stored or requested values fall back to everyday", () => {
  const storage = fakeStorage();
  storage.setItem(STORAGE_KEY, "<b>evil</b>");
  const store = createModeStore(storage);
  assert.equal(store.getMode(), "everyday");
  store.setMode("bogus");
  assert.equal(storage.map.get(STORAGE_KEY), "<b>evil</b>");
});

test("a throwing storage (private browsing) keeps the choice in memory", () => {
  const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };
  const store = createModeStore(broken);
  assert.equal(store.getMode(), "everyday");
  store.setMode("deep");
  assert.equal(store.getMode(), "deep");
});
