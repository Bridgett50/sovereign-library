import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createProvenancePanel } from "../src/provenance/provenance-panel.mjs";
import { installFakeDom, findAll } from "./fixtures/fake-dom.mjs";
import { genAllowList, genTablet } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

after(installFakeDom());

test("Feature: provenance-rights, Property 16: Deep-study mode controls exactly the rendered layer set", () => {
  repeat(150, (rng) => {
    const allowList = genAllowList(rng);
    const tabletData = genTablet(rng);
    const host = document.createElement("div");
    const panel = createProvenancePanel(host, { tabletData, allowList });
    const deepStudy = rng.bool();
    panel.show(rng.pick(tabletData.passages).number, { deepStudy });
    const layers = findAll(host, ".layer-entry").map((e) => e.getAttribute("data-layer"));
    assert.deepEqual([...layers].sort(), (deepStudy ? ["latin1541", "newtonEnglish", "newtonLatin", "modern"] : ["latin1541", "newtonEnglish", "modern"]).sort());
    // Deep-study also lists the full citation of every Source.
    const lists = findAll(host, "ul.citation-list");
    assert.equal(lists.length, deepStudy ? 1 : 0);
    if (deepStudy) assert.equal(lists[0].children.length, allowList.sources.length);
    // Default call has deep-study off.
    panel.show(tabletData.passages[0].number);
    assert.equal(findAll(host, ".layer-entry").length, 3);
  });
});
