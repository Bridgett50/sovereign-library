import test, { after } from "node:test";
import assert from "node:assert/strict";
import { renderLayerEntry, renderVerified } from "../src/provenance/provenance-panel.mjs";
import { installFakeDom, findAll } from "./fixtures/fake-dom.mjs";
import { repeat } from "./fixtures/repeat.mjs";

after(installFakeDom());

const record = (whereVerified) => ({ layerKey: "modern", label: "L", sourceId: "s", what: "w", rights: "r", whereVerified, locator: "l", disclosure: null });
const CHARS = "abcdef:/.?&=<>\"' -_#%";

test("Feature: provenance-rights, Property 17: whereVerified renders as a safe link only when URL-shaped", () => {
  repeat(300, (rng) => {
    const tail = rng.str(rng.int(0, 20), CHARS);
    const value = rng.pick(["http://", "https://", "", "HTTP://", " https://", "ftp://", "javascript:", "//", "http:/", "https:", "this repo"]) + tail;
    const urlShaped = value.startsWith("http://") || value.startsWith("https://");
    const entry = renderLayerEntry(record(value));
    const anchors = findAll(entry, "a");
    assert.equal(anchors.length, urlShaped ? 1 : 0, JSON.stringify(value));
    if (urlShaped) {
      assert.equal(anchors[0].textContent, value);
      assert.equal(anchors[0].getAttribute("href"), value);
      assert.equal(anchors[0].getAttribute("rel"), "noopener noreferrer");
      assert.equal(anchors[0].getAttribute("target"), "_blank");
    }
    assert.ok(entry.textContent.includes(value));
    assert.equal(renderVerified(value).tagName, urlShaped ? "A" : "SPAN");
  });
});
