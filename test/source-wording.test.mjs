import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { REPO, readRepoFile, realTablet, realAllowList } from "./fixtures/repo.mjs";

const HOLDER = "Wikimedia Commons, marked Public domain, source e-rara (the Commons page does not name the holding library)";
const SPEC_FILES = [".kiro/specs/provenance-rights/requirements.md", ".kiro/specs/provenance-rights/design.md"];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
}

// Files whose text can reach a reader of the app, plus the README.
const userFacing = () => [
  "index.html",
  "README.md",
  "data/tablet.json",
  "data/rights-allowlist.json",
  ...walk("src").filter((f) => /\.(mjs|js|css|html)$/.test(f)),
  ...walk("styles"),
];

test("no user-facing string asserts ZB Zürich as the holding library", () => {
  for (const f of userFacing()) assert.doesNotMatch(readRepoFile(f), /ZB Z(ü|u|ue)rich|Zentralbibliothek/i, f);
});

test("the Petreius image credit says the Commons page does not name the holding library", () => {
  const [petreius] = realTablet().images;
  assert.equal(petreius.credit, HOLDER);
  const row = realAllowList().sources.find((s) => s.id === "petreius-1541");
  assert.ok(row.rights.includes(HOLDER.replace("Wikimedia Commons, ", "")), "allow-list rights cell");
});

test("the Petreius caption states only the signature Z and the catchword Hortula=", () => {
  const [petreius] = realTablet().images;
  assert.equal(
    petreius.extraCaption,
    'The foot of the page carries the signature "Z" and the catchword "Hortula=", the first word of the text that follows. This shelf stops at the end of the tablet.',
  );
});

test("no file claims the 1541 page starts or ends with a Hortulanus commentary", () => {
  const files = ["research/sources.md", "scripts/build-data.mjs", "data/tablet.json", "README.md", ...SPEC_FILES, ...walk("src")];
  for (const f of files) {
    assert.doesNotMatch(readRepoFile(f), /start of (a|the next text, a) Hortulanus commentary|ends with the start of a/i, f);
  }
});

test("the specs carry the corrected Petreius wording", () => {
  for (const f of SPEC_FILES) {
    const t = readRepoFile(f);
    assert.match(t, /signature (\\?"Z\\?")/, f);
    assert.match(t, /Hortula=/, f);
    assert.match(t, /does not use the following text/, f);
    assert.doesNotMatch(t, /ZB Zürich/, f);
  }
});

test("unverified catalogue details are labelled UNVERIFIED in sources.md and never reach the data or the UI", () => {
  const sources = readRepoFile("research/sources.md");
  const line = sources.split("\n").filter((l) => /ffrench|Angot|1672|Zetzner/.test(l));
  assert.ok(line.length > 0);
  assert.match(sources, /UNVERIFIED[^]*?Zetzner/);
  assert.match(sources, /not used in the app/i);
  for (const f of userFacing()) assert.doesNotMatch(readRepoFile(f), /ffrench|Charles Angot|Angot|\b1672\b|Zetzner/, f);
});

test("source-verifier agent: write is declared and allowed only through a path-limited rule on to the single verification log", () => {
  const a = JSON.parse(readRepoFile(".kiro/agents/source-verifier.json"));
  assert.ok(a.tools.includes("write"));
  assert.ok(!a.allowedTools.includes("write"), "write is not blanket-allowed: only the path-limited fs_write rule allows it");
  assert.deepEqual(a.toolsSettings.write.allowedPaths, ["research/verification-log.md"]);
  const writeRules = a.permissions.rules.filter((r) => r.capability === "fs_write");
  assert.deepEqual(writeRules.map((r) => r.match), [["research/verification-log.md"]]);
  assert.ok(writeRules.every((r) => r.effect === "allow"));
  assert.doesNotMatch(a.description, /read-only/i);
  assert.match(a.description, /research\/verification-log\.md/);
});

test("accessibility audit is titled as scripted and keeps the no-assistive-technology statement", () => {
  const t = readRepoFile("docs/accessibility-audit.md");
  assert.match(t, /^# Scripted accessibility audit/);
  assert.match(t, /provenance/i);
  assert.match(t, /no session with a real screen reader/);
});

test("verification log: superseded pass-1 wording sits only in the final appendix", () => {
  const t = readRepoFile("research/verification-log.md");
  const marker = "## Appendix: superseded pass-1 notes (kept for history)";
  const at = t.indexOf(marker);
  assert.ok(at > 0);
  assert.equal(t.indexOf(marker, at + 1), -1);
  assert.equal(t.slice(0, at).includes("I did not open or read the page image"), false);
  assert.equal(t.slice(0, at).includes("_(Done in Pass 2.)_"), false);
  assert.ok(t.slice(at).includes("I did not open or read the page image"));
  assert.equal(t.slice(at + marker.length).includes("\n## "), false, "the appendix is the last H2");
});

test("lumina-guide tasks no longer say the verification log has not been updated", () => {
  assert.doesNotMatch(readRepoFile(".kiro/specs/lumina-guide/tasks.md"), /has not been updated/);
});

test("video script: narration is disclosed as synthetic, captions burned in, no music, no Indiana text claim", () => {
  const t = readRepoFile("docs/video-script.md");
  assert.match(t, /Narration and caption \(exact words\)/);
  assert.match(t, /synthetic voice/i);
  assert.match(t, /burned in as captions/i);
  assert.match(t, /No music/);
  assert.match(t, /no Indiana transcription appears on screen/);
  assert.doesNotMatch(t, /\b373 tests\b/);
});
