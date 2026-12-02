import test from "node:test";
import assert from "node:assert/strict";
import { createFsSource, createOverlaySource } from "../scripts/checks/file-source.mjs";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { formatReport } from "../scripts/checks/violation.mjs";
import { decide } from "../scripts/hooks/guard-write.mjs";
import { injectFault, FAULT_FAMILIES, genAllowList } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { makeTempDir } from "./fixtures/tmp.mjs";
import { payload, writeFixture } from "./fixtures/guard-fixture.mjs";

test("Feature: provenance-rights, Property 25: Write_Guard verdicts match the Validator on the same overlay content", () => {
  const root = makeTempDir();
  repeat(150, (rng) => {
    const base = writeFixture(root, rng);
    const forTablet = rng.bool();
    const file = forTablet ? "data/tablet.json" : "data/rights-allowlist.json";
    let proposed;
    if (forTablet) {
      const t = rng.bool(0.6) ? injectFault(rng, base.tablet, rng.pick(FAULT_FAMILIES)).tablet : base.tablet;
      // Sometimes drop an image so an on-disk asset becomes unmapped.
      if (rng.bool(0.2)) t.images = t.images.slice(1);
      proposed = rng.bool(0.05) ? "{ nope" : JSON.stringify(t);
    } else {
      const a = rng.bool(0.5) ? genAllowList(rng) : structuredClone(base.allowList);
      if (rng.bool(0.4)) a.sources.splice(rng.int(0, 3), 1);
      if (rng.bool(0.2)) a.sources[0].id = a.sources[1].id;
      proposed = JSON.stringify(a);
    }
    const overlay = createOverlaySource(createFsSource(root), new Map([[file, proposed]]));
    let expected = runAllChecks(overlay);
    // The guard validates the allow-list alone for allow-list writes, and (Assumption 7)
    // does not demand that a newly named asset file exists yet.
    expected = forTablet ? expected.filter((v) => v.rule !== "assets.missing-file") : expected.filter((v) => v.rule.startsWith("allowlist."));
    const got = decide(payload(file, proposed), root);
    assert.equal(got.exitCode, expected.length ? 2 : 0, `${file}: ${JSON.stringify(expected)}`);
    assert.equal(got.stderr, formatReport(expected));
  });
});
