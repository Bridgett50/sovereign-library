import test from "node:test";
import assert from "node:assert/strict";
import { realAllowList, realTablet, runNode, readRepoFile } from "./fixtures/repo.mjs";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";
import { payload } from "./fixtures/guard-fixture.mjs";
import { GHOST_ERROR } from "../src/shared/ghost-messages.mjs";

// Workspace with the real data, stand-in image files and the real Steering_Table.
function workspace() {
  const root = makeTempDir();
  const tablet = realTablet();
  const files = {
    "data/rights-allowlist.json": JSON.stringify(realAllowList()),
    "data/tablet.json": JSON.stringify(tablet),
    ".kiro/steering/rights-allowlist.md": readRepoFile(".kiro/steering/rights-allowlist.md"),
  };
  for (const img of tablet.images) files[img.file] = "x";
  writeFiles(root, files);
  return root;
}
const guard = (root, stdin) => runNode("scripts/hooks/guard-write.mjs", [], { cwd: root, input: stdin });

test("0 for an unrelated path, with no output", () => {
  const r = guard(workspace(), payload("src/app.mjs", "anything"));
  assert.equal(r.status, 0);
  assert.equal(r.stdout + r.stderr, "");
});

test("0 for a valid tablet.json", () => {
  const r = guard(workspace(), payload("data/tablet.json", JSON.stringify(realTablet())));
  assert.equal(r.status, 0, r.stderr);
});

test("2 for a tablet.json with an unknown sourceId", () => {
  const t = realTablet();
  t.passages[0].layers.latin1541.sourceId = "hortulanus-1931";
  const r = guard(workspace(), payload("data/tablet.json", JSON.stringify(t)));
  assert.equal(r.status, 2);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
  assert.match(r.stderr, /hortulanus-1931/);
});

test("2 for a tablet.json with a missing sourceId", () => {
  const t = realTablet();
  delete t.images[1].sourceId;
  const r = guard(workspace(), payload("data/tablet.json", JSON.stringify(t)));
  assert.equal(r.status, 2);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
});

test("2 for an unmapped assets/ path", () => {
  const r = guard(workspace(), payload("assets/sources/stray.jpg", "bytes"));
  assert.equal(r.status, 2);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
});

test("0 for a mapped assets/ path", () => {
  const r = guard(workspace(), payload("assets/sources/khunrath-amphitheatrum-1609.jpg", "bytes"));
  assert.equal(r.status, 0, r.stderr);
});

test("2 for an altered allow-list", () => {
  const a = realAllowList();
  a.sources[2].rights = "Public domain (anything goes)";
  const r = guard(workspace(), payload("data/rights-allowlist.json", JSON.stringify(a)));
  assert.equal(r.status, 2);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
});

test("1 for invalid JSON on stdin", () => {
  const r = guard(workspace(), "{ not json");
  assert.equal(r.status, 1);
  assert.ok(r.stderr.length > 0);
});

test("1 for empty stdin", () => {
  assert.equal(guard(workspace(), "").status, 1);
});

test("0 for a payload with no path", () => {
  const r = guard(workspace(), JSON.stringify({ tool_name: "fs_write", tool_input: { text: "x" } }));
  assert.equal(r.status, 0);
  assert.equal(r.stdout + r.stderr, "");
});
