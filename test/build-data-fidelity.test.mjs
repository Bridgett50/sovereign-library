import test from "node:test";
import assert from "node:assert/strict";
import { parseSourcesDoc, buildTabletData, LAYER_KEYS } from "../scripts/build-data.mjs";
import { genSourcesMd, genText, sectionLines } from "./fixtures/gen-sources-md.mjs";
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

test("optional Plain sense and Interpretation lines are parsed when present and skipped when absent", () => {
  repeat(60, (rng) => {
    const { head, passages } = genSourcesMd(rng);
    const extra = new Map();
    const body = passages.flatMap((p) => {
      const lines = sectionLines(p);
      if (rng.bool()) {
        const plain = genText(rng);
        const interp = genText(rng);
        extra.set(p.number, { plain, interp });
        lines.splice(lines.length - 1, 0, `- Plain sense (original-2026): ${plain}`, `- Interpretation (original-2026): ${interp}`);
      }
      return lines;
    });
    const data = buildTabletData(parseSourcesDoc([...head, ...body].join("\n") + "\n"));
    for (const p of data.passages) {
      const want = extra.get(p.number);
      const own = p.notes.filter((n) => n.id === `p${p.number}-interp-passage`);
      if (want) {
        assert.equal(p.plainSense.text, want.plain);
        assert.equal(p.plainSense.sourceId, "original-2026");
        assert.equal(own.length, 1);
        assert.equal(own[0].text, want.interp);
        assert.equal(own[0].kind, "Interpretation");
      } else {
        assert.equal(p.plainSense, undefined);
        assert.equal(own.length, 0);
      }
    }
  });
});
