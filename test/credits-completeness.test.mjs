import test, { after } from "node:test";
import assert from "node:assert/strict";
import { getCredits } from "../src/credits/credits-model.mjs";
import { createCreditsPanel } from "../src/credits/credits-panel.mjs";
import { installFakeDom, findAll } from "./fixtures/fake-dom.mjs";
import { genAllowList, genTablet, randText } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

after(installFakeDom());

test("Feature: provenance-rights, Property 18: Credits_Model/Panel record completeness, traceability, and alt text", () => {
  repeat(150, (rng) => {
    const allowList = genAllowList(rng);
    const tablet = genTablet(rng);
    tablet.images = Array.from({ length: rng.int(0, 20) }, (_, i) => ({
      ...genTablet(rng).images[0],
      id: `i${i}`,
      file: `assets/i${i}.jpg`,
      title: randText(rng),
      sourceId: rng.pick(allowList.sources).id,
    }));
    const records = getCredits(tablet, allowList);
    assert.equal(records.length, tablet.images.length);
    records.forEach((r, i) => {
      const img = tablet.images[i];
      const src = allowList.sources.find((s) => s.id === img.sourceId);
      assert.equal(r.imageId, img.id);
      assert.equal(r.title, img.title);
      assert.equal(r.credit, img.credit);
      assert.equal(r.rightsStatus, img.rightsStatus);
      assert.equal(r.role, img.role);
      assert.deepEqual(r.source, { id: src.id, what: src.what, rights: src.rights, whereVerified: src.whereVerified });
    });
    const panel = createCreditsPanel(tablet, allowList);
    const figures = findAll(panel.element, "figure");
    assert.equal(figures.length, records.length);
    figures.forEach((fig, i) => {
      const r = records[i];
      const alt = findAll(fig, "img")[0].getAttribute("alt");
      assert.ok(alt.includes(r.title) && alt.includes(r.source.what));
      const caption = findAll(fig, "figcaption")[0].textContent;
      for (const v of [r.credit, r.rightsStatus, r.title]) assert.ok(caption.includes(v));
    });
  });
});
