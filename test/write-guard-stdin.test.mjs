import test from "node:test";
import assert from "node:assert/strict";
import { decide } from "../scripts/hooks/guard-write.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { makeTempDir } from "./fixtures/tmp.mjs";
import { payload } from "./fixtures/guard-fixture.mjs";

const isJson = (s) => {
  try {
    JSON.parse(s);
    return true;
  } catch {
    return false;
  }
};

test("Feature: provenance-rights, Property 28: Write_Guard treats unparsable stdin as exit 1", () => {
  const root = makeTempDir();
  let samples = 0;
  repeat(300, (rng) => {
    const good = payload("data/tablet.json", "{}");
    const s = rng.pick([
      () => "",
      () => rng.str(rng.int(1, 5), " \n\t"),
      () => good.slice(0, rng.int(1, good.length - 1)),
      () => rng.str(rng.int(1, 40), "abc{}[],:\"\\ \u0000é<>"),
      () => good + rng.str(rng.int(1, 5), "}]x"),
    ])();
    if (isJson(s) && s.trim() !== "") return;
    samples++;
    const got = decide(s, root);
    assert.equal(got.exitCode, 1, JSON.stringify(s));
    assert.ok(got.stderr.length > 0);
  });
  assert.ok(samples > 150);
});
