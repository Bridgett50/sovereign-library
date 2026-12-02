import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validate } from "../scripts/validate.mjs";
import { realAllowList, realTablet, runNode, REPO } from "./fixtures/repo.mjs";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";
import { GHOST_ERROR } from "../src/shared/ghost-messages.mjs";

// A fixture built from the real data with tiny stand-in image files, then mutated.
function fixture(mutate = () => {}, { extra = {}, skip = [] } = {}) {
  const root = makeTempDir();
  const tablet = realTablet();
  const allow = realAllowList();
  const files = { "data/rights-allowlist.json": JSON.stringify(allow), "data/tablet.json": JSON.stringify(tablet) };
  for (const img of tablet.images) files[img.file] = "x";
  const ctx = { tablet, allow, files };
  mutate(ctx);
  files["data/tablet.json"] = JSON.stringify(ctx.tablet);
  files["data/rights-allowlist.json"] = JSON.stringify(ctx.allow);
  for (const s of skip) delete files[s];
  writeFiles(root, { ...files, ...extra });
  return root;
}

function expectRejected(root, rule) {
  const r = runNode("scripts/validate.mjs", [root]);
  assert.equal(r.status, 2, r.stdout);
  assert.equal(r.stderr.split("\n")[0], GHOST_ERROR);
  assert.ok(r.stderr.split("\n").length > 2 || r.stderr.split("\n")[1] !== "", "detail line present");
  const rules = validate(root).map((v) => v.rule);
  assert.ok(rules.includes(rule), `${rule} in ${rules}`);
}

test("the real repository passes with exit 0", () => {
  const r = runNode("scripts/validate.mjs", [], { cwd: REPO });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim().split("\n").length, 1);
  assert.deepEqual(validate(REPO), []);
});

const cases = [
  ["3.3 layer without sourceId", (c) => delete c.tablet.passages[3].layers.newtonLatin.sourceId, "tablet.sourceId-missing"],
  ["3.3 image without sourceId", (c) => delete c.tablet.images[0].sourceId, "tablet.sourceId-missing"],
  ["3.4 unknown sourceId", (c) => (c.tablet.images[0].sourceId = "hortulanus-1931"), "tablet.sourceId-unknown"],
  ["3.5 layer mapped to the wrong source", (c) => (c.tablet.passages[0].layers.modern.sourceId = "newton-keynes-28"), "source.layer-mapping"],
  ["3.6 layer cites khunrath", (c) => (c.tablet.passages[0].layers.latin1541.sourceId = "khunrath-1609"), "source.khunrath-not-text"],
  ["3.6 note cites khunrath", (c) => c.tablet.passages[0].notes[0].sourceIds.push("khunrath-1609"), "source.khunrath-not-text"],
  ["3.7 khunrath image not context", (c) => (c.tablet.images[1].role = "source-page"), "source.khunrath-role"],
  ["3.8 petreius image not source-page", (c) => (c.tablet.images[0].role = "context"), "source.petreius-role"],
  ["4.1 note without text", (c) => (c.tablet.passages[0].notes[0].text = ""), "tablet.field-missing"],
  ["4.1 note without sourceIds", (c) => (c.tablet.passages[0].notes[0].sourceIds = []), "tablet.note-sourceIds"],
  ["4.2 unrecognised note kind", (c) => (c.tablet.passages[0].notes[0].kind = "Rumor"), "tablet.note-kind"],
  ["4.3 interpretation without original-2026", (c) => (c.tablet.passages[0].notes.at(-1).sourceIds = ["newton-keynes-28"]), "tablet.interpretation-source"],
  ["7.7 image without credit", (c) => delete c.tablet.images[0].credit, "tablet.image-credit-missing"],
  ["7.7 image without rightsStatus", (c) => delete c.tablet.images[1].rightsStatus, "tablet.image-rightsStatus-missing"],
  ["9.2 image file missing on disk", () => {}, "assets.missing-file", { skip: ["assets/sources/khunrath-amphitheatrum-1609.jpg"] }],
  ["9.1 unmapped file under assets/", () => {}, "assets.unmapped-file", { extra: { "assets/stray.jpg": "x" } }],
  ["9.3 file escapes assets/", (c) => (c.tablet.images[0].file = "assets/../data/tablet.json"), "assets.path"],
  ["9.3 file outside assets/", (c) => (c.tablet.images[0].file = "data/rights-allowlist.json"), "assets.path"],
  ["9.4 duplicate image id", (c) => (c.tablet.images[1].id = c.tablet.images[0].id), "assets.duplicate-id"],
  ["9.4 duplicate image file", (c) => (c.tablet.images[1].file = c.tablet.images[0].file), "assets.duplicate-file"],
  ["9.7 wrong field type", (c) => (c.tablet.passages[0].layers.modern.text = 12), "tablet.field-type"],
  ["9.7 missing required field", (c) => delete c.tablet.passages[0].layers.modern, "tablet.field-missing"],
  ["9.7 passage number out of range", (c) => (c.tablet.passages[0].number = 16), "tablet.passage-number"],
  ["9.7 duplicate passage number", (c) => (c.tablet.passages[1].number = 1), "tablet.passage-duplicate"],
  ["1.6 allow-list edited", (c) => (c.allow.sources[0].rights += "!"), "allowlist.parity-cell"],
];
for (const [name, mutate, rule, opts] of cases) {
  test(`fails with the ghost error: ${name}`, () => {
    // Parity needs the steering file in the fixture.
    const extra = { ...(opts?.extra ?? {}), ".kiro/steering/rights-allowlist.md": fs.readFileSync(path.join(REPO, ".kiro/steering/rights-allowlist.md"), "utf8") };
    expectRejected(fixture(mutate, { ...opts, extra }), rule);
  });
}

test("9.9 a symbolic link under assets/ is rejected", () => {
  const root = fixture();
  fs.symlinkSync(path.join(root, "data", "tablet.json"), path.join(root, "assets", "link.jpg"));
  expectRejected(root, "assets.symlink");
});

test("9.6 a missing tablet.json is rejected", () => {
  const root = fixture();
  fs.rmSync(path.join(root, "data", "tablet.json"));
  expectRejected(root, "tablet.unreadable");
});

test("9.6 an invalid tablet.json is rejected", () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, "data", "tablet.json"), "{ not json");
  expectRejected(root, "tablet.unreadable");
});

test("1.5 a missing allow-list is rejected", () => {
  const root = fixture();
  fs.rmSync(path.join(root, "data", "rights-allowlist.json"));
  expectRejected(root, "allowlist.unreadable");
});

test("1.5 an allow-list that is not valid JSON is rejected", () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, "data", "rights-allowlist.json"), "[");
  expectRejected(root, "allowlist.unreadable");
});
