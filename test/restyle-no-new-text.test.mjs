// R6: the restyle adds no visible text of its own. The credit line and note are the only new strings,
// and they reach the page through data (images[].credit / extraCaption), never through src/ or index.html.
import { sourceLabel } from "../src/shared/sources.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createCreditsPanel } from "../src/credits/credits-panel.mjs";
import { creditsSourcesNode } from "../src/projector/render.mjs";
import { creditsViewModel } from "../src/projector/view-models.mjs";
import { installFakeDom, findAll } from "./fixtures/fake-dom.mjs";
import { REPO, readRepoFile, realTablet, realAllowList } from "./fixtures/repo.mjs";

after(installFakeDom());

// Frozen visible text of index.html, captured before the restyle (baseline task 1).
// Changing page copy later means updating this list on purpose.
const FROZEN_INDEX_TEXT = [
  "The Sovereign Library: First Working Shelf",
  "Skip to the projector",
  "Sovereign Library",
  "The manuscript room",
  "The Sovereign Library:",
  "First Working Shelf",
  "Loving Grace Technologies · Kiroween 2026",
  "Credits",
  "Papyrus",
  "Parchment",
  "soon",
  "Scroll",
  "soon",
  "Source notes",
  "The Emerald Tablet",
  "· Tabula Smaragdina",
  "Fifteen passages in three layers: the 1541 Latin, a summary of Newton's manuscript with a link to his own words, and a modern rendering. Touch one to light it up.",
  "Tabula Smaragdina Hermetis Trismegisti",
  "De Alchemia, Nuremberg 1541 · Keynes MS 28 · Modern rendering (original to this project)",
  "Loading the passages…",
  "Completum est.",
  "Manuscript study · illustrative facsimile",
  "Reveal",
  "Examine",
  "Compare",
  "Ask LUMINA",
  "‹",
  "Passage",
  "Go",
  "›",
  "More",
  "A−",
  "100%",
  "A+",
  "Deep study:",
  "off",
  "The holographic projector",
  "Jump to LUMINA",
  "LUMINA, the mock guide, is waking. She composes every answer on this device from the shelf's own sources: no network and no AI service.",
  "From the library walls",
  "The 1541 printed book is public domain, and so is Khunrath's 1609 engraving in the United States. Newton's wording is linked from Indiana University's page, not reproduced here. The room and papyrus pictures are the owner's ChatGPT concept art: decoration, not a source and not public domain. Open",
  "Credits",
  "for each source and its rights.",
];

const FROZEN_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'";

const CREDIT_LINE = "Concept art generated with ChatGPT for Loving Grace Technologies.";
const CREDIT_NOTE = "The papyrus-room look is decorative concept art, not a historical image or a manuscript.";

function visibleTextNodes(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, "\n")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

function listSrcFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listSrcFiles(rel));
    else out.push(rel);
  }
  return out;
}

test("index.html visible text equals the frozen list", () => {
  assert.deepEqual(visibleTextNodes(readRepoFile("index.html")), FROZEN_INDEX_TEXT);
});

test("every CSS content: value is empty, none or the existing glyph string", () => {
  for (const file of ["styles/library.css", "styles/provenance.css"]) {
    const css = readRepoFile(file).replace(/\/\*[\s\S]*?\*\//g, "");
    const values = [...css.matchAll(/(?<![-\w])content\s*:\s*([^;}]+)/g)].map((m) => m[1].trim());
    assert.ok(values.length > 0 || file.endsWith("provenance.css"), `${file} has content declarations`);
    for (const v of values) assert.ok(['""', "none", '"✦ "'].includes(v), `${file}: content: ${v}`);
  }
});

test("the CSP meta tag is unchanged; index.html has no inline style, style element or img", () => {
  const html = readRepoFile("index.html");
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
  assert.ok(m, "CSP meta tag present");
  assert.equal(m[1], FROZEN_CSP);
  assert.doesNotMatch(html, /\sstyle\s*=/i);
  assert.doesNotMatch(html, /<style\b/i);
  assert.doesNotMatch(html, /<img\b/i);
});

test("the credit line and note occur in no file under src/ and not in index.html", () => {
  const files = [...listSrcFiles("src"), "index.html"];
  for (const f of files) {
    const text = readRepoFile(f);
    for (const s of [CREDIT_LINE, CREDIT_NOTE]) assert.ok(!text.includes(s), `${f} contains a credit string`);
  }
});

test("the credit strings carry no passage text, Greek letters or 'As above'", () => {
  const latinWords = new Set();
  for (const p of realTablet().passages) {
    for (const key of ["latin1541"]) {
      for (const w of p.layers[key].text.toLowerCase().match(/\p{L}{5,}/gu) ?? []) latinWords.add(w);
    }
  }
  for (const s of [CREDIT_LINE, CREDIT_NOTE]) {
    assert.doesNotMatch(s, /as above/i);
    assert.doesNotMatch(s, /[\u0370-\u03ff\u1f00-\u1fff]/u);
    for (const w of s.toLowerCase().match(/\p{L}{5,}/gu) ?? []) assert.ok(!latinWords.has(w), `Latin word "${w}"`);
  }
});

// ---- the Credits dialog gains exactly the credit line, the note and one source row (Req 6.3) ----

function textStrings(root) {
  const out = [];
  const visit = (node) => {
    for (const child of node.childNodes) {
      if (child.childNodes) visit(child);
      else out.push(child.data);
    }
  };
  visit(root);
  return out;
}

// Multiset difference a \ b.
function minus(a, b) {
  const rest = [...b];
  const out = [];
  for (const x of a) {
    const i = rest.indexOf(x);
    if (i >= 0) rest.splice(i, 1);
    else out.push(x);
  }
  return out;
}

const withoutArt = (tablet) => ({ ...tablet, images: tablet.images.filter((i) => i.role !== "decorative-art") });

test("the Credits dialog built from the real data shows exactly two more strings than without the art", () => {
  const tablet = realTablet();
  const allow = realAllowList();
  const withArt = textStrings(createCreditsPanel(tablet, allow).element);
  const plain = textStrings(createCreditsPanel(withoutArt(tablet), allow).element);
  assert.deepEqual(minus(plain, withArt), [], "nothing was lost");
  assert.deepEqual(minus(withArt, plain).sort(), [CREDIT_LINE, CREDIT_NOTE].sort());
});

test("the 'Text and image sources' list gains one item, built from the allow-list row", () => {
  const tablet = realTablet();
  const allow = realAllowList();
  const full = creditsSourcesNode(creditsViewModel(tablet, allow));
  const plain = creditsSourcesNode(creditsViewModel(withoutArt(tablet), allow));
  const items = (node) => findAll(node, "li").map((li) => li.textContent);
  const gained = minus(items(full), items(plain));
  assert.equal(items(full).length, items(plain).length + 1);
  assert.deepEqual(minus(items(plain), items(full)), []);
  const row = allow.sources.find((s) => s.id === "concept-art-chatgpt-2026");
  assert.deepEqual(gained, [`${sourceLabel(row.id)}: ${row.what}. Rights: ${row.rights} Used for: image. Verified at: ${row.whereVerified}`]);
});
