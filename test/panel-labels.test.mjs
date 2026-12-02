import test, { after } from "node:test";
import assert from "node:assert/strict";
import { renderNote, createProvenancePanel } from "../src/provenance/provenance-panel.mjs";
import { getProvenance } from "../src/provenance/provenance-model.mjs";
import { installFakeDom, findAll, walk } from "./fixtures/fake-dom.mjs";
import { genAllowList, genTablet, randText } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const restore = installFakeDom();
after(restore);

const KINDS = ["Documented", "Translation note", "Interpretation"];

test("Feature: provenance-rights, Property 10: Statement labels render as visible, assistive-tech-exposed text", () => {
  repeat(200, (rng) => {
    const kind = rng.pick(KINDS);
    const note = {
      kind,
      text: randText(rng),
      isModernReading: rng.bool(),
      sources: Array.from({ length: rng.int(0, 3) }, () => ({ id: randText(rng, 2, 8), what: randText(rng), rights: randText(rng), whereVerified: randText(rng) })),
    };
    const node = renderNote(note);
    assert.ok(node.textContent.includes(kind));
    const labels = findAll(node, "span.label");
    assert.equal(labels.length, 1);
    assert.equal(labels[0].textContent, kind);
    // Real text, not hidden from assistive technology.
    walk(node, (n) => {
      assert.equal(n.hasAttribute("aria-hidden"), false);
      assert.equal(n.hasAttribute("hidden"), false);
    });
    assert.equal(node.textContent.includes("modern reading"), note.isModernReading);
  });
});

test("Feature: provenance-rights, Property 10 (panel): every note on screen carries its label", () => {
  repeat(100, (rng) => {
    const allowList = genAllowList(rng);
    const tabletData = genTablet(rng);
    const host = document.createElement("div");
    const panel = createProvenancePanel(host, { tabletData, allowList });
    const n = rng.pick(tabletData.passages).number;
    panel.show(n, { deepStudy: rng.bool() });
    const shown = findAll(host, "li.note");
    const expected = getProvenance(tabletData, allowList, n).notes;
    assert.equal(shown.length, expected.length);
    shown.forEach((li, i) => assert.equal(findAll(li, "span.label")[0].textContent, expected[i].kind));
  });
});
