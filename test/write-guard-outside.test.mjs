import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { decide } from "../scripts/hooks/guard-write.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { makeTempDir } from "./fixtures/tmp.mjs";
import { payload } from "./fixtures/guard-fixture.mjs";

const SEG = ["src", "x.mjs", "README.md", "data-old", "assets-old", ".kiro", "..", ".", "dataset.json", "a b", "tablet.json"];

test("Feature: provenance-rights, Property 24: Write_Guard allows anything outside data/ and assets/", () => {
  const root = makeTempDir();
  let samples = 0;
  repeat(300, (rng) => {
    const p = Array.from({ length: rng.int(1, 4) }, () => rng.pick(SEG)).join("/");
    const target = rng.pick([p, "/" + p, path.join(root, p), "../" + p]);
    const rel = path.relative(root, path.resolve(root, target)).split(path.sep).join("/");
    const inScope = rel === "data" || rel.startsWith("data/") || rel === "assets" || rel.startsWith("assets/");
    if (inScope) return;
    samples++;
    const text = rng.pick(["", "{", "not json", '{"passages":5}', "x".repeat(rng.int(0, 50))]);
    assert.deepEqual(decide(payload(target, text), root), { exitCode: 0, stderr: "" }, target);
  });
  assert.ok(samples > 100);
});
