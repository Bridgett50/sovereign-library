// R7: the Credits dialog shows the concept art as one credit block, never as figures, and the
// deep-study citation list skips the concept-art source. Fixture data only (no dependency on the real data).
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createCreditsPanel, groupDecorativeCredits } from "../src/credits/credits-panel.mjs";
import { getCredits } from "../src/credits/credits-model.mjs";
import { renderCitations } from "../src/provenance/provenance-panel.mjs";
import { DECORATIVE_ROLE, DECORATIVE_SOURCE_IDS } from "../src/shared/sources.mjs";
import { installFakeDom, findAll, walk } from "./fixtures/fake-dom.mjs";
import { REPO } from "./fixtures/repo.mjs";

after(installFakeDom());

const ID = "concept-art-chatgpt-2026";
const CREDIT_LINE = "Concept art generated with ChatGPT for Loving Grace Technologies.";
const CREDIT_NOTE = "The papyrus-room look is decorative concept art, not a historical image or a manuscript.";

const allowRows = [
  { id: "petreius-1541", what: "Petreius", rights: "Public domain.", whereVerified: "https://example.org/p" },
  { id: "newton-keynes-28", what: "Newton", rights: "Public domain.", whereVerified: "https://example.org/n" },
  { id: "khunrath-1609", what: "Khunrath", rights: "Public domain.", whereVerified: "https://example.org/k" },
  { id: "original-2026", what: "Original", rights: "Ours.", whereVerified: "this repo" },
];
const conceptRow = { id: ID, what: "Concept art", rights: "Owner-created, decorative only.", whereVerified: "owner's library" };
const allowFive = { version: 1, sources: [...allowRows, conceptRow] };
const allowFour = { version: 1, sources: allowRows };

const normalImages = () => [
  { id: "page", file: "assets/sources/page.jpg", title: "Page", sourceId: "petreius-1541", credit: "C1", rightsStatus: "Public domain", role: "source-page" },
  { id: "engraving", file: "assets/sources/eng.jpg", title: "Engraving", sourceId: "khunrath-1609", credit: "C2", rightsStatus: "Public domain", role: "context", extraCaption: "Context only." },
];
const decorativeImages = (credit = CREDIT_LINE, note = CREDIT_NOTE) =>
  ["a", "b", "c"].map((n) => ({
    id: `art-${n}`, file: `assets/art/${n}.webp`, title: `Art ${n}`, sourceId: ID, credit, rightsStatus: "Owner-created, decorative only", role: DECORATIVE_ROLE, extraCaption: note,
  }));
const tabletWith = (images) => ({ version: 1, passages: [], images });
const withArt = () => tabletWith([...normalImages(), ...decorativeImages()]);
const withoutArt = () => tabletWith(normalImages());

const tagCounts = (root) => {
  const counts = {};
  walk(root, (n) => (counts[n.tagName] = (counts[n.tagName] ?? 0) + 1));
  return counts;
};

test("the shared constants name the role and the source id", () => {
  assert.equal(DECORATIVE_ROLE, "decorative-art");
  assert.deepEqual([...DECORATIVE_SOURCE_IDS], [ID]);
  assert.ok(Object.isFrozen(DECORATIVE_SOURCE_IDS));
});

test("groupDecorativeCredits: one pair for identical records, two when notes differ, none without decorative records", () => {
  const rec = (over) => ({ imageId: "x", role: DECORATIVE_ROLE, credit: "A", extraCaption: "N", ...over });
  assert.deepEqual(groupDecorativeCredits([rec({}), rec({}), rec({})]), [{ credit: "A", note: "N" }]);
  assert.deepEqual(groupDecorativeCredits([rec({}), rec({ extraCaption: "M" }), rec({})]), [
    { credit: "A", note: "N" },
    { credit: "A", note: "M" },
  ]);
  assert.deepEqual(groupDecorativeCredits([rec({ role: "context" }), rec({ role: "source-page" })]), []);
  assert.deepEqual(groupDecorativeCredits([]), []);
});

test("groupDecorativeCredits keeps first-seen order and does not mutate its input", () => {
  const rec = (credit, note) => ({ role: DECORATIVE_ROLE, credit, extraCaption: note });
  const input = [rec("B", "1"), { role: "context", credit: "Z", extraCaption: null }, rec("A", "2"), rec("B", "1")];
  const before = JSON.stringify(input);
  assert.deepEqual(groupDecorativeCredits(input), [{ credit: "B", note: "1" }, { credit: "A", note: "2" }]);
  assert.equal(JSON.stringify(input), before);
});

test("createCreditsPanel: figures for normal images only, one credit block with the exact strings after the last figure", () => {
  const panel = createCreditsPanel(withArt(), allowFive).element;
  assert.equal(findAll(panel, "figure").length, 2);
  assert.equal(findAll(panel, "img").length, 2);
  const blocks = findAll(panel, ".credit-concept-art");
  assert.equal(blocks.length, 1);
  const credit = findAll(blocks[0], "p.concept-art-credit");
  const note = findAll(blocks[0], "p.concept-art-note");
  assert.equal(credit.length, 1);
  assert.equal(note.length, 1);
  assert.equal(credit[0].textContent, CREDIT_LINE);
  assert.equal(note[0].textContent, CREDIT_NOTE);
  const list = findAll(panel, ".credits-list")[0];
  const kids = list.children;
  const lastFigure = Math.max(...kids.map((k, i) => (k.tagName === "FIGURE" ? i : -1)));
  assert.ok(kids.indexOf(blocks[0]) > lastFigure, "block after the last figure");
  // the credit text appears once in the whole dialog
  assert.equal(panel.textContent.split(CREDIT_LINE).length - 1, 1);
  assert.equal(panel.textContent.split(CREDIT_NOTE).length - 1, 1);
});

test("createCreditsPanel without a decorative image keeps today's structure", () => {
  const plain = tagCounts(createCreditsPanel(withoutArt(), allowFour).element);
  const art = tagCounts(createCreditsPanel(withArt(), allowFive).element);
  assert.equal(findAll(createCreditsPanel(withoutArt(), allowFour).element, ".credit-concept-art").length, 0);
  assert.deepEqual({ ...plain, DIV: plain.DIV + 1, P: (plain.P ?? 0) + 2 }, art);
  // every record without art goes through the figure path
  assert.equal(plain.FIGURE, getCredits(withoutArt(), allowFour).length);
});

test("credit strings reach the dialog as text only", () => {
  const BAD = ["<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "\"><svg onload=1>"];
  for (const credit of BAD) {
    for (const note of BAD) {
      const clean = tagCounts(createCreditsPanel(withArt(), allowFive).element);
      const poisoned = createCreditsPanel(tabletWith([...normalImages(), ...decorativeImages(credit, note)]), allowFive).element;
      assert.deepEqual(tagCounts(poisoned), clean);
      assert.equal(findAll(poisoned, "script").length, 0);
      assert.equal(findAll(poisoned, "p.concept-art-credit")[0].textContent, credit);
      assert.equal(findAll(poisoned, "p.concept-art-note")[0].textContent, note);
    }
  }
});

test("renderCitations skips the concept-art source and leaves a four-row list unchanged", () => {
  const five = renderCitations(allowFive);
  const items = findAll(five, "li");
  assert.equal(items.length, 4);
  for (const li of items) assert.ok(!li.textContent.startsWith(ID), li.textContent);
  const four = renderCitations(allowFour);
  assert.equal(five.textContent, four.textContent);
  assert.deepEqual(tagCounts(five), tagCounts(four));
});

test("the edited source files do not use innerHTML", () => {
  for (const f of ["src/shared/sources.mjs", "src/credits/credits-panel.mjs", "src/provenance/provenance-panel.mjs"]) {
    assert.doesNotMatch(fs.readFileSync(path.join(REPO, f), "utf8"), /\binnerHTML\b/, f);
  }
});
