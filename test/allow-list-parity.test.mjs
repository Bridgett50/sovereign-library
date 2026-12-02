import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createFsSource } from "../scripts/checks/file-source.mjs";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { readRepoFile, realAllowList } from "./fixtures/repo.mjs";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";

function parityViolations(allowList, { withSteering = true } = {}) {
  const root = makeTempDir();
  const files = { "data/rights-allowlist.json": JSON.stringify(allowList) };
  if (withSteering) files[".kiro/steering/rights-allowlist.md"] = readRepoFile(".kiro/steering/rights-allowlist.md");
  writeFiles(root, files);
  return runAllChecks(createFsSource(root)).filter((v) => v.rule.startsWith("allowlist."));
}

test("the real allow-list matches the Steering_Table", () => {
  assert.deepEqual(parityViolations(realAllowList()), []);
});

test("an added Source fails parity", () => {
  const a = realAllowList();
  a.sources.push({ id: "hortulanus-1931", what: "w", rights: "r", whereVerified: "v" });
  const rules = parityViolations(a).map((v) => v.rule);
  assert.ok(rules.includes("allowlist.parity-extra"));
});

test("a removed Source fails parity", () => {
  const a = realAllowList();
  a.sources.pop();
  const rules = parityViolations(a).map((v) => v.rule);
  assert.ok(rules.includes("allowlist.parity-missing"));
});

test("an edited cell fails parity", () => {
  const a = realAllowList();
  a.sources[1].rights += " (edited)";
  const found = parityViolations(a);
  assert.deepEqual(found.map((v) => v.rule), ["allowlist.parity-cell"]);
  assert.match(found[0].location, /newton-keynes-28\.rights/);
});

test("an absent Steering_Table skips the parity check", () => {
  const a = realAllowList();
  a.sources[1].rights += " (edited)";
  assert.deepEqual(parityViolations(a, { withSteering: false }), []);
  assert.equal(fs.existsSync(path.join(makeTempDir(), ".kiro")), false);
});
