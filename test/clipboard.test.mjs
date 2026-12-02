// cite-and-link Requirements 3.2, 3.3, 6.3, 6.4: the shared copyText helper, against a fake navigator.
import test from "node:test";
import assert from "node:assert/strict";
import { copyText } from "../src/shared/clipboard.mjs";
import { readRepoFile } from "./fixtures/repo.mjs";

test("resolves { ok: true } and passes the exact text when writeText resolves", async () => {
  const written = [];
  const win = { navigator: { clipboard: { writeText: async (text) => void written.push(text) } } };
  const text = "Line one\n\nLine two: “quoted” <b>&</b> http://x.example/#passage-3";
  assert.deepEqual(await copyText(win, text), { ok: true });
  assert.deepEqual(written, [text]);
});

test("resolves { ok: false } when navigator or clipboard is missing", async () => {
  for (const win of [{}, { navigator: {} }, { navigator: { clipboard: null } }, { navigator: { clipboard: {} } }, null, undefined]) {
    assert.deepEqual(await copyText(win, "x"), { ok: false });
  }
});

test("resolves { ok: false } and does not throw when writeText rejects or throws", async () => {
  const rejects = { navigator: { clipboard: { writeText: () => Promise.reject(new DOMException("denied", "NotAllowedError")) } } };
  const throws = { navigator: { clipboard: { writeText: () => { throw new Error("blocked"); } } } };
  assert.deepEqual(await copyText(rejects, "x"), { ok: false });
  assert.deepEqual(await copyText(throws, "x"), { ok: false });
});

test("the helper reads no global navigator and makes no network call", () => {
  const src = readRepoFile("src/shared/clipboard.mjs");
  assert.doesNotMatch(src, /globalThis|\bfetch\b|localStorage|execCommand/);
  assert.match(src, /win/);
});
