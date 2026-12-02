import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { realAllowList, realTablet, runNode } from "./fixtures/repo.mjs";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";
import { payload } from "./fixtures/guard-fixture.mjs";
import { GHOST_ERROR } from "../src/shared/ghost-messages.mjs";

// Task 12 (provenance-rights): unknown layer keys and any non-allow-listed sourceId are violations.

const STEELE = { text: "x", locator: "p. 1", sourceId: "steele-singer-1928" };

function filesWith(mutate) {
  const tablet = realTablet();
  mutate(tablet);
  return { "data/rights-allowlist.json": JSON.stringify(realAllowList()), "data/tablet.json": JSON.stringify(tablet) };
}
const rulesFor = (mutate) => runAllChecks(memorySource(filesWith(mutate)));

function workspace(mutate = () => {}) {
  const root = makeTempDir();
  const files = filesWith(mutate);
  for (const img of realTablet().images) files[img.file] = "x";
  writeFiles(root, files);
  return root;
}

test("the real tablet has no unknown layer keys or stray sourceIds", () => {
  assert.deepEqual(rulesFor(() => {}).filter((v) => /layer-unknown|sourceId-unknown/.test(v.rule)), []);
});

test("an unknown layer key is a violation, located by passage and key", () => {
  const found = rulesFor((t) => (t.passages[0].layers.steeleSinger = { ...STEELE }));
  const unknown = found.filter((v) => v.rule === "tablet.layer-unknown");
  assert.equal(unknown.length, 1);
  assert.equal(unknown[0].location, "passage 1 / layer steeleSinger");
});

test("an unknown layer key with an allow-listed sourceId is still a violation", () => {
  const found = rulesFor((t) => (t.passages[2].layers.extra = { text: "x", locator: "y", sourceId: "original-2026" }));
  assert.deepEqual(found.map((v) => v.rule).filter((r) => r !== "assets.missing-file"), ["tablet.layer-unknown"]);
});

test("a non-allow-listed sourceId on an unknown layer is reported too", () => {
  const found = rulesFor((t) => (t.passages[0].layers.steeleSinger = { ...STEELE }));
  const bad = found.filter((v) => v.rule === "tablet.sourceId-unknown");
  assert.equal(bad.length, 1);
  assert.match(bad[0].message, /steele-singer-1928/);
  assert.match(bad[0].location, /steeleSinger/);
});

test("a non-allow-listed sourceId outside layers, notes and images is a violation", () => {
  const cases = [
    [(t) => (t.passages[0].sourceRegion.sourceId = "steele-singer-1928"), /sourceRegion/],
    [(t) => (t.passages[3].plainSense = { text: "x", sourceId: "holmyard-1923" }), /plainSense/],
    [(t) => (t.extra = { nested: [{ sourceIds: ["original-2026", "hortulanus-1931"] }] }), /hortulanus-1931/],
    [(t) => (t.sourceId = "steele-singer-1928"), /steele-singer-1928/],
  ];
  for (const [mutate, pattern] of cases) {
    const found = rulesFor(mutate).filter((v) => v.rule === "tablet.sourceId-unknown");
    assert.equal(found.length, 1, JSON.stringify(found));
    assert.match(found[0].location + " " + found[0].message, pattern);
  }
});

test("a sourceId that is not a string is a violation", () => {
  const found = rulesFor((t) => (t.passages[0].sourceRegion.sourceId = 42));
  assert.equal(found.filter((v) => v.rule === "tablet.sourceId-unknown").length, 1);
});

test("an already-checked bad sourceId is reported once, not twice", () => {
  const found = rulesFor((t) => (t.passages[0].layers.modern.sourceId = "steele-singer-1928"));
  assert.equal(found.filter((v) => v.rule === "tablet.sourceId-unknown").length, 1);
});

test("CLI: validate.mjs exits 2 with the ghost error for an unknown layer key", () => {
  const r = runNode("scripts/validate.mjs", [workspace((t) => (t.passages[0].layers.steeleSinger = { ...STEELE }))]);
  assert.equal(r.status, 2, r.stdout);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
  assert.match(r.stderr, /steeleSinger/);
});

test("write guard denies a tablet.json that adds an unknown layer key", () => {
  const t = realTablet();
  t.passages[0].layers.steeleSinger = { ...STEELE };
  const r = runNode("scripts/hooks/guard-write.mjs", [], { cwd: workspace(), input: payload("data/tablet.json", JSON.stringify(t)) });
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
  assert.match(r.stderr, /steeleSinger/);
});

test("write guard denies an unknown layer key even with an allow-listed sourceId", () => {
  const t = realTablet();
  t.passages[0].layers.extra = { text: "x", locator: "y", sourceId: "original-2026" };
  const r = runNode("scripts/hooks/guard-write.mjs", [], { cwd: workspace(), input: payload("data/tablet.json", JSON.stringify(t)) });
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
});

test("write guard denies passage 1 modern layer set to steele-singer-1928", () => {
  const t = realTablet();
  t.passages[0].layers.modern.sourceId = "steele-singer-1928";
  const r = runNode("scripts/hooks/guard-write.mjs", [], { cwd: workspace(), input: payload("data/tablet.json", JSON.stringify(t)) });
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
  assert.match(r.stderr, /steele-singer-1928/);
});
