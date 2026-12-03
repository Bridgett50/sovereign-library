// Rights rule: no line of Indiana University's transcription of Newton's Keynes MS 28 may sit in the live data,
// the research file, the page or the source. The Newton layer is our own summary plus a link to the Indiana folio.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { INDIANA_PHRASES, INDIANA_SCAN, indianaHits, checkIndianaText } from "../scripts/checks/indiana-text.mjs";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { realAllowList, realTablet, readRepoFile } from "./fixtures/repo.mjs";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const walk = (dir) =>
  fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const scanned = () => [...INDIANA_SCAN.files, ...INDIANA_SCAN.dirs.flatMap(walk), ...walk("styles"), ...walk("docs").filter((f) => f.endsWith(".md") && !/qc-report|review/.test(f))];

test("the denylist is substantial: English and Latin-copy fragments, none of them single words", () => {
  assert.ok(INDIANA_PHRASES.length >= 30);
  for (const p of INDIANA_PHRASES) assert.ok(p.split(" ").length >= 3, p);
});

test("no scanned file (data, research, page, README, src, styles, docs) contains an Indiana transcription fragment", () => {
  for (const f of scanned()) assert.deepEqual(indianaHits(readRepoFile(f)), [], f);
});

test("every Newton layer is our own words plus a link to a folio on the Indiana page", () => {
  for (const p of realTablet().passages) {
    const layer = p.layers.newtonNote;
    assert.ok(layer.text.length > 40, `passage ${p.number} has a real summary`);
    assert.match(layer.link, /^https:\/\/newton\.dlib\.indiana\.edu\/text\/ALCH00017\/normalized#f2[rv]$/);
    assert.deepEqual(indianaHits(layer.text), []);
    assert.equal(p.layers.newtonLatin, undefined, "no Latin-copy transcription layer");
    assert.equal(p.layers.newtonEnglish, undefined, "no English transcription layer");
  }
});

test("the allow-list says Newton's wording is linked, not reproduced", () => {
  const row = realAllowList().sources.find((s) => s.id === "newton-keynes-28");
  assert.match(row.rights, /stores none of that transcription/);
  assert.match(row.rights, /links to the Indiana page/);
  assert.match(row.rights, /non-commercial/);
});

test("the validator fails, with rights.indiana-transcription, when a transcription line comes back", () => {
  for (const phrase of [INDIANA_PHRASES[2], INDIANA_PHRASES[22], "Tis true, without lying!".toLowerCase().replace("!", "") + " " + "and all things have their birth from this one thing"]) {
    for (const file of ["data/tablet.json", "research/sources.md", "index.html", "README.md", "src/lumina/lumina.mjs", "src/deep/new-file.mjs"]) {
      const v = checkIndianaText(memorySource({ [file]: `before ${phrase.toUpperCase()}\n after` }));
      assert.equal(v.length >= 1, true, `${file}: ${phrase}`);
      assert.equal(v[0].rule, "rights.indiana-transcription");
    }
  }
  assert.deepEqual(checkIndianaText(memorySource({ "index.html": "Newton has mediation where the 1541 print has meditatione; perfectionis" })), []);
});

test("runAllChecks reports the Indiana rule on the real repo files plus one planted line", () => {
  const files = {};
  for (const f of [...INDIANA_SCAN.files, ...INDIANA_SCAN.dirs.flatMap(walk)]) files[f] = readRepoFile(f);
  files["src/planted.mjs"] = `// ${INDIANA_PHRASES[0]}`;
  const rules = runAllChecks(memorySource(files)).map((v) => v.rule);
  assert.ok(rules.includes("rights.indiana-transcription"));
});
