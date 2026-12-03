import test, { after } from "node:test";
import assert from "node:assert/strict";
import { getProvenance } from "../src/provenance/provenance-model.mjs";
import { renderLayerEntry } from "../src/provenance/provenance-panel.mjs";
import { sourceLabel } from "../src/shared/sources.mjs";
import { installFakeDom } from "./fixtures/fake-dom.mjs";
import { genAllowList, genTablet, SOURCE_IDS } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

after(installFakeDom());

test("Feature: provenance-rights, Property 11: Provenance_Model record completeness and traceability", () => {
  repeat(150, (rng) => {
    const allow = genAllowList(rng);
    const tablet = genTablet(rng);
    const p = rng.pick(tablet.passages);
    for (const layer of Object.values(p.layers)) layer.sourceId = rng.pick(SOURCE_IDS);
    const { records } = getProvenance(tablet, allow, p.number);
    assert.deepEqual(records.map((r) => r.layerKey), ["latin1541", "newtonNote", "modern"]);
    for (const r of records) {
      const layer = p.layers[r.layerKey];
      const src = allow.sources.find((s) => s.id === layer.sourceId);
      assert.equal(r.sourceId, layer.sourceId);
      assert.equal(r.what, src.what);
      assert.equal(r.rights, src.rights);
      assert.equal(r.whereVerified, src.whereVerified);
      assert.equal(r.locator, layer.locator);
      const text = renderLayerEntry(r).textContent;
      for (const v of [r.label, sourceLabel(r.sourceId), r.what, r.rights, r.whereVerified, r.locator]) {
        assert.ok(text.includes(v), `${JSON.stringify(v)} missing from the rendered entry`);
      }
      if (r.disclosure) assert.ok(text.includes(r.disclosure));
    }
  });
});
