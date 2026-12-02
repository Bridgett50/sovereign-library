import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createProvenancePanel } from "../src/provenance/provenance-panel.mjs";
import { createCreditsPanel } from "../src/credits/credits-panel.mjs";
import { installFakeDom, findAll, walk } from "./fixtures/fake-dom.mjs";
import { genAllowList, genTablet } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

after(installFakeDom());

const BAD = ["<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "&amp; \" ' < >", "\"><svg onload=1>", "</li><script>", "x' onmouseover='y"];
const tagCounts = (root) => {
  const counts = {};
  walk(root, (n) => (counts[n.tagName] = (counts[n.tagName] ?? 0) + 1));
  return counts;
};

test("Feature: provenance-rights, Property 29: No data string is ever interpreted as markup", () => {
  repeat(120, (rng) => {
    const allowList = genAllowList(rng);
    const tabletData = genTablet(rng);
    const clean = { allowList: structuredClone(allowList), tabletData: structuredClone(tabletData) };
    const bad = () => rng.pick(BAD);
    // Poison every string the panels render.
    for (const s of allowList.sources) Object.assign(s, { what: bad(), rights: bad(), whereVerified: (/^https?:\/\//.test(s.whereVerified) ? "https://x/" : "") + bad() });
    for (const p of tabletData.passages) {
      for (const l of Object.values(p.layers)) l.locator = bad();
      for (const n of p.notes) n.text = bad();
    }
    for (const i of tabletData.images) {
      Object.assign(i, { title: bad(), credit: bad(), rightsStatus: bad() });
      if (i.extraCaption !== undefined) i.extraCaption = bad();
    }

    const p = rng.pick(tabletData.passages);
    const cleanP = clean.tabletData.passages.find((x) => x.number === p.number);
    const render = (data, deepStudy) => {
      const host = document.createElement("div");
      createProvenancePanel(host, data).show(p.number, { deepStudy });
      return host;
    };
    const deep = rng.bool();
    const host = render({ tabletData, allowList }, deep);
    // Same element structure as the unpoisoned data: strings added no element.
    assert.deepEqual(tagCounts(host), tagCounts(render(clean, deep)));
    assert.equal(findAll(host, "script").length, 0);
    const text = host.textContent;
    for (const n of p.notes) assert.ok(text.includes(n.text));

    const credits = createCreditsPanel(tabletData, allowList);
    assert.deepEqual(tagCounts(credits.element), tagCounts(createCreditsPanel(clean.tabletData, clean.allowList).element));
    assert.equal(findAll(credits.element, "script").length, 0);
    for (const i of tabletData.images) assert.ok(credits.element.textContent.includes(i.title));
  });
});
