// QC pass 1, fix 4: the Khunrath rights wording follows what the Commons page says
// (Houghton Library believes the image is public domain in the United States and asks for a citation).
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readRepoFile, realAllowList, realTablet } from "./fixtures/repo.mjs";
import { IMAGES } from "../scripts/build-data.mjs";
import { createCreditsPanel } from "../src/credits/credits-panel.mjs";
import { creditsViewModel } from "../src/projector/view-models.mjs";
import { creditsSourcesNode } from "../src/projector/render.mjs";
import { installFakeDom } from "./fixtures/fake-dom.mjs";

after(installFakeDom());

const STATUS = "Public domain in the United States (per Houghton Library, via Wikimedia Commons)";
const CITATION = "Typ 620.09.482, Houghton Library, Harvard University";

const khunrathImage = (tablet) => tablet.images.find((i) => i.sourceId === "khunrath-1609");

test("the IMAGES constant carries the exact status and the full citation", () => {
  const img = IMAGES.find((i) => i.sourceId === "khunrath-1609");
  assert.equal(img.rightsStatus, STATUS);
  assert.ok(img.credit.includes(CITATION), img.credit);
});

test("data/tablet.json matches the IMAGES constant (rebuilt)", () => {
  const img = khunrathImage(realTablet());
  const expected = IMAGES.find((i) => i.sourceId === "khunrath-1609");
  assert.equal(img.rightsStatus, expected.rightsStatus);
  assert.equal(img.credit, expected.credit);
});

test("the allow-list row and the steering table both say it, with the required citation", () => {
  const row = realAllowList().sources.find((s) => s.id === "khunrath-1609");
  assert.ok(row.rights.startsWith(STATUS), row.rights);
  assert.ok(row.rights.includes(`Required citation: ${CITATION}`), row.rights);
  const steering = readRepoFile(".kiro/steering/rights-allowlist.md");
  assert.ok(steering.includes(row.rights), "steering row differs from the allow-list row");
});

test("the Credits dialog and the sources list show the status and citation", () => {
  const tablet = realTablet();
  const allow = realAllowList();
  const panelText = createCreditsPanel(tablet, allow).element.textContent;
  assert.ok(panelText.includes(`Rights status: ${STATUS}.`), "image caption status");
  assert.ok(panelText.includes(`Credit: ${CITATION}`), "image caption credit");
  const sources = creditsSourcesNode(creditsViewModel(tablet, allow)).textContent;
  assert.ok(sources.includes(STATUS), "sources list status");
  assert.ok(sources.includes(CITATION), "sources list citation");
});

test("no shipped text still describes the Khunrath image as plain 'Public domain'", () => {
  for (const file of ["data/tablet.json", "data/rights-allowlist.json", "scripts/build-data.mjs", "README.md"]) {
    const text = readRepoFile(file);
    assert.doesNotMatch(text, /Public domain \(Commons, Houghton Library\)/, file);
    assert.doesNotMatch(text, /Houghton Library, Typ 620\.09\.482, Public domain/, file);
  }
  assert.match(readRepoFile("README.md"), /Typ 620\.09\.482, Houghton Library, Harvard University/);
});
