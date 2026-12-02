// R7: the optional fifth allow-list id and the decorative-art role, with every other rule intact.
import test from "node:test";
import assert from "node:assert/strict";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { IMAGE_ROLES } from "../scripts/checks/tablet-schema.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset, SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const CONCEPT = "concept-art-chatgpt-2026";
const FIVE_IDS = [...SOURCE_IDS, CONCEPT];
const ROLES = ["context", "source-page", "decorative-art"];

const conceptRow = {
  id: CONCEPT,
  what: "Concept art generated with ChatGPT for Loving Grace Technologies",
  rights: "Owner-created concept art for this project, used as decorative background and projector imagery only; not historical evidence and not a manuscript",
  whereVerified: "owner's ChatGPT library, Dec 2026",
};

// A clean fileset whose allow-list has the fifth row, with extra images appended.
function build(rng, { withFifth = true, mutateAllow, mutateTablet, extraFiles = {} } = {}) {
  const base = genFileset(rng);
  const allowList = structuredClone(base.allowList);
  if (withFifth) allowList.sources.push({ ...conceptRow });
  mutateAllow?.(allowList);
  const tablet = structuredClone(base.tablet);
  mutateTablet?.(tablet);
  const files = { ...base.files, ...extraFiles };
  files["data/rights-allowlist.json"] = JSON.stringify(allowList);
  files["data/tablet.json"] = JSON.stringify(tablet);
  for (const img of tablet.images) files[img.file] ??= "x";
  return { files, tablet, allowList };
}
const decorative = (n, over = {}) => ({
  id: `art-${n}`,
  file: `assets/art/art-${n}.webp`,
  title: "Decorative art",
  sourceId: CONCEPT,
  credit: "Concept art",
  rightsStatus: "Owner-created",
  role: "decorative-art",
  ...over,
});
const rulesOf = (files) => runAllChecks(memorySource(files)).map((v) => v.rule);
const violationsOf = (files) => runAllChecks(memorySource(files));

test("optional id: four ids and five ids both pass, other ids are still unknown, a missing fixed id still fails", () => {
  repeat(40, (rng) => {
    const four = build(rng, { withFifth: false });
    assert.equal(rulesOf(four.files).filter((r) => r.startsWith("allowlist.")).length, 0);
    const five = build(rng);
    assert.equal(rulesOf(five.files).filter((r) => r.startsWith("allowlist.")).length, 0);

    for (const bad of ["hortulanus-1931", "concept-art-chatgpt-2027"]) {
      const f = build(rng, { mutateAllow: (a) => a.sources.push({ ...conceptRow, id: bad }) });
      assert.ok(rulesOf(f.files).includes("allowlist.unknown-id"), bad);
    }
    for (const gone of SOURCE_IDS) {
      const f = build(rng, { mutateAllow: (a) => (a.sources = a.sources.filter((s) => s.id !== gone)) });
      assert.ok(rulesOf(f.files).includes("allowlist.missing-id"), gone);
    }
  });
});

test("role: IMAGE_ROLES includes decorative-art, a coupled image is clean, banner is still rejected", () => {
  assert.ok(IMAGE_ROLES.includes("decorative-art"));
  repeat(40, (rng) => {
    const ok = build(rng, { mutateTablet: (t) => t.images.push(decorative(1)) });
    assert.deepEqual(violationsOf(ok.files), []);
    const banner = build(rng, { mutateTablet: (t) => t.images.push(decorative(1, { role: "banner" })) });
    assert.ok(rulesOf(banner.files).includes("tablet.field-type"));
  });
});

test("coupling: source.concept-art-role fires iff exactly one of 'cites concept art' and 'role decorative-art'", () => {
  repeat(10, (rng) => {
    for (const sourceId of FIVE_IDS) {
      for (const role of ROLES) {
        const f = build(rng, { mutateTablet: (t) => t.images.push(decorative(1, { sourceId, role })) });
        const found = rulesOf(f.files);
        const cites = sourceId === CONCEPT;
        const deco = role === "decorative-art";
        assert.equal(found.includes("source.concept-art-role"), cites !== deco, `${sourceId} / ${role}`);
        assert.equal(found.includes("source.khunrath-role"), sourceId === "khunrath-1609" && role !== "context", `${sourceId} / ${role}`);
        assert.equal(found.includes("source.petreius-role"), sourceId === "petreius-1541" && role !== "source-page", `${sourceId} / ${role}`);
      }
    }
  });
});

test("not text: a layer, plainSense, sourceRegion or note citing concept art is reported once per place", () => {
  repeat(20, (rng) => {
    const places = {
      layer: (p) => (p.layers[rng.pick(Object.keys(p.layers))].sourceId = CONCEPT),
      plainSense: (p) => (p.plainSense = { text: "x", sourceId: CONCEPT, locator: "y" }),
      sourceRegion: (p) => (p.sourceRegion = { imageId: "art-1", sourceId: CONCEPT }),
      note: (p) => p.notes[0].sourceIds.push(CONCEPT),
    };
    for (const [name, apply] of Object.entries(places)) {
      const f = build(rng, {
        mutateTablet: (t) => {
          t.images.push(decorative(1));
          apply(t.passages[0]);
        },
      });
      const hits = violationsOf(f.files).filter((v) => v.rule === "source.concept-art-not-text");
      assert.equal(hits.length, 1, name);
    }
    const clean = build(rng, { mutateTablet: (t) => t.images.push(decorative(1)) });
    assert.ok(!rulesOf(clean.files).includes("source.concept-art-not-text"));
  });
});

test("no other rule is weakened: path, duplicate file and unmapped file under assets/art/ still fire", () => {
  repeat(20, (rng) => {
    const outside = build(rng, { mutateTablet: (t) => t.images.push(decorative(1, { file: "art/outside.webp" })) });
    assert.ok(rulesOf(outside.files).includes("assets.path"));
    const traversal = build(rng, { mutateTablet: (t) => t.images.push(decorative(1, { file: "assets/../art.webp" })) });
    assert.ok(rulesOf(traversal.files).includes("assets.path"));
    const dup = build(rng, { mutateTablet: (t) => t.images.push(decorative(1), decorative(2, { file: "assets/art/art-1.webp" })) });
    assert.ok(rulesOf(dup.files).includes("assets.duplicate-file"));
    const unmapped = build(rng, { extraFiles: { "assets/art/stray.webp": "x" } });
    const found = violationsOf(unmapped.files).filter((v) => v.rule === "assets.unmapped-file");
    assert.deepEqual(found.map((v) => v.file), ["assets/art/stray.webp"]);
    const unknownSource = build(rng, { withFifth: false, mutateTablet: (t) => t.images.push(decorative(1)) });
    assert.ok(rulesOf(unknownSource.files).includes("tablet.sourceId-unknown"));
  });
});
