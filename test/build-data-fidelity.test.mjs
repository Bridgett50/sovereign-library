import test from "node:test";
import assert from "node:assert/strict";
import { parseSourcesDoc, buildTabletData, LAYER_KEYS } from "../scripts/build-data.mjs";
import { genSourcesMd } from "./fixtures/gen-sources-md.mjs";
import { repeat } from "./fixtures/repeat.mjs";

test("Feature: provenance-rights, Property 3: Sources.md extraction fidelity", () => {
  repeat(100, (rng) => {
    const { md, passages } = genSourcesMd(rng);
    const data = buildTabletData(parseSourcesDoc(md));
    assert.equal(data.passages.length, passages.length);
    passages.forEach((p, i) => {
      const out = data.passages[i];
      assert.equal(out.number, p.number);
      for (const key of LAYER_KEYS) {
        assert.ok(out.layers[key].text.length > 0);
        assert.equal(out.layers[key].text, p.texts[key], `passage ${p.number} ${key}`);
        assert.equal(out.layers[key].locator, p.locators[key]);
      }
    });
  });
});
