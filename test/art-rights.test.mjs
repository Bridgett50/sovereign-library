// R7 on the real repository: the concept-art source row, steering parity, the three images[] entries,
// the sources.md section, a clean validator run, and the Write_Guard verdicts for each art file.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as build from "../scripts/build-data.mjs";
import { createFsSource } from "../scripts/checks/file-source.mjs";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { parseSteeringTable, normalizeCell } from "../scripts/checks/allow-list.mjs";
import { decide } from "../scripts/hooks/guard-write.mjs";
import { REPO, readRepoFile, realAllowList, realTablet } from "./fixtures/repo.mjs";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";
import { payload } from "./fixtures/guard-fixture.mjs";

const ID = "concept-art-chatgpt-2026";
const OWNER = {
  id: ID,
  what: "Concept art generated with ChatGPT for Loving Grace Technologies",
  rights: "Owner-created concept art for this project, used as decorative background and projector imagery only; not historical evidence and not a manuscript",
  whereVerified: "owner's ChatGPT library, Dec 2026",
};
const ART_FILES = ["assets/art/bg-chamber.webp", "assets/art/brass-projector.webp", "assets/art/lantern-beam.webp", "assets/art/papyrus-sheet.webp", "assets/art/papyrus-tall.webp"];

test("the allow-list has the concept-art row, cell for cell the owner's strings", () => {
  const row = realAllowList().sources.find((s) => s.id === ID);
  assert.ok(row, "row present");
  for (const f of ["what", "rights", "whereVerified"]) assert.equal(row[f], OWNER[f], f);
});

test("the steering table has the same row (identical after normalizeCell) and a prose note", () => {
  const md = readRepoFile(".kiro/steering/rights-allowlist.md");
  const row = parseSteeringTable(md).find((r) => r.id === ID);
  assert.ok(row, "steering row present");
  for (const f of ["what", "rights", "whereVerified"]) assert.equal(normalizeCell(row[f]), OWNER[f], f);
  const note = md.split(/\r?\n/).find((l) => !l.trim().startsWith("|") && l.includes(ID));
  assert.ok(note, "a prose line names the id");
  assert.match(note, /decorative/i);
  assert.match(note, /cannot back text/i);
});

test("data/tablet.json has seven images, the last five decorative with the exact credit and note", () => {
  const { images } = realTablet();
  assert.equal(images.length, 7);
  assert.equal(typeof build.CONCEPT_ART_CREDIT, "string");
  assert.equal(typeof build.CONCEPT_ART_NOTE, "string");
  const art = images.slice(2);
  assert.deepEqual(art.map((i) => i.file), ART_FILES);
  for (const img of art) {
    assert.equal(img.sourceId, ID);
    assert.equal(img.role, "decorative-art");
    assert.equal(img.credit, build.CONCEPT_ART_CREDIT);
    assert.equal(img.extraCaption, build.CONCEPT_ART_NOTE);
    assert.ok(img.title.trim() && img.rightsStatus.trim());
  }
  assert.equal(new Set(art.map((i) => i.credit)).size, 1);
  assert.equal(new Set(art.map((i) => i.rightsStatus)).size, 1);
  assert.equal(new Set(art.map((i) => i.extraCaption)).size, 1);
  for (const img of images.slice(0, 2)) assert.notEqual(img.role, "decorative-art");
});

test("research/sources.md has the 'Decorative art (not a witness)' section naming all four files", () => {
  const md = readRepoFile("research/sources.md");
  const start = md.indexOf("## Decorative art (not a witness)");
  assert.ok(start >= 0, "heading present");
  const next = md.indexOf("\n## ", start + 5);
  const section = md.slice(start, next === -1 ? undefined : next);
  for (const f of ART_FILES) assert.ok(section.includes(f), f);
  assert.ok(md.indexOf("## Witnesses") < start, "after Witnesses");
});

test("the validator finds nothing wrong in the real repository", () => {
  assert.deepEqual(runAllChecks(createFsSource(REPO)), []);
});

test("Write_Guard: allows each art file, denies without an images[] entry or without the allow-list row", () => {
  const root = makeTempDir();
  const copy = (rel) => (fs.existsSync(path.join(REPO, rel)) ? fs.readFileSync(path.join(REPO, rel)) : null);
  const base = {
    "data/rights-allowlist.json": copy("data/rights-allowlist.json"),
    "data/tablet.json": copy("data/tablet.json"),
    ".kiro/steering/rights-allowlist.md": copy(".kiro/steering/rights-allowlist.md"),
  };
  for (const f of ART_FILES) base[f] = copy(f);
  writeFiles(root, base);

  const tablet = realTablet();
  const allow = realAllowList();
  for (const f of ART_FILES) {
    writeFiles(root, { "data/tablet.json": JSON.stringify(tablet, null, 2), "data/rights-allowlist.json": JSON.stringify(allow, null, 2) });
    assert.equal(decide(payload(f, ""), root).exitCode, 0, `${f} allowed`);

    const noEntry = { ...tablet, images: tablet.images.filter((i) => i.file !== f) };
    writeFiles(root, { "data/tablet.json": JSON.stringify(noEntry, null, 2) });
    const unmapped = decide(payload(f, ""), root);
    assert.equal(unmapped.exitCode, 2, `${f} unmapped`);
    assert.match(unmapped.stderr, /no images\[\] entry in data\/tablet\.json names this file/, "hook.asset-unmapped");

    writeFiles(root, {
      "data/tablet.json": JSON.stringify(tablet, null, 2),
      "data/rights-allowlist.json": JSON.stringify({ ...allow, sources: allow.sources.filter((s) => s.id !== ID) }, null, 2),
    });
    const noSource = decide(payload(f, ""), root);
    assert.equal(noSource.exitCode, 2, `${f} without source`);
    assert.match(noSource.stderr, /sourceId "concept-art-chatgpt-2026" is not on the allow-list/, "hook.asset-source");
  }
});
