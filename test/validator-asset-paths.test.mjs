import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { runAllChecks } from "../scripts/checks/index.mjs";
import { memorySource } from "./fixtures/memory-source.mjs";
import { genFileset } from "./fixtures/gen-tablet.mjs";
import { repeat } from "./fixtures/repeat.mjs";

const SEGMENTS = ["a", "b", "img.jpg", "..", ".", "assets", "data", "x y"];

function genPath(rng) {
  const kind = rng.int(0, 4);
  const mid = Array.from({ length: rng.int(1, 4) }, () => rng.pick(SEGMENTS)).join("/");
  if (kind === 0) return "assets/" + mid;
  if (kind === 1) return mid;
  if (kind === 2) return "/" + mid;
  if (kind === 3) return "assets/../" + mid;
  return rng.pick(["C:\\x.jpg", "..\\assets\\x.jpg", "assets\\..\\data\\tablet.json", "assets", "assets/"]);
}

// Reference: a path is acceptable only if it has no ".." segment, is relative,
// and resolves to a location strictly inside assets/.
function oracleBad(file) {
  if (/^([\\/]|[A-Za-z]:)/.test(file)) return true;
  if (file.split(/[\\/]+/).includes("..")) return true;
  const resolved = path.posix.resolve("/repo", file.replace(/\\/g, "/"));
  return !resolved.startsWith("/repo/assets/");
}

test("Feature: provenance-rights, Property 22: Asset paths cannot escape assets/", () => {
  repeat(300, (rng) => {
    const base = genFileset(rng);
    const file = genPath(rng);
    const t = structuredClone(base.tablet);
    t.images = [{ ...t.images[0], file }];
    const files = { ...base.files, "data/tablet.json": JSON.stringify(t) };
    const found = runAllChecks(memorySource(files)).filter((v) => v.rule === "assets.path");
    assert.equal(found.length > 0, oracleBad(file), JSON.stringify(file));
  });
});
