import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  createProjectorState,
  normalizeCompare,
  ZOOM_STEPS,
  DEFAULT_ZOOM_INDEX,
  COMPARE_LAYERS,
  STATUSES,
  VIEWS,
} from "../src/projector/projector-state.mjs";
import { repeat } from "./fixtures/repeat.mjs";
import { REPO } from "./fixtures/repo.mjs";

// ---------- examples ----------

test("a fresh projector has nothing selected, nothing revealed, default zoom", () => {
  const s = createProjectorState().getState();
  assert.equal(s.selectedPassage, null);
  assert.equal(s.revealed, false);
  assert.equal(s.view, "none");
  assert.equal(s.zoomLevel, DEFAULT_ZOOM_INDEX);
  assert.equal(s.compare, null);
  assert.equal(s.status, "ok");
  assert.ok(ZOOM_STEPS.length >= 3);
});

test("reveal with no selection is rejected and leaves reveal state unchanged", () => {
  const p = createProjectorState();
  const s = p.reveal();
  assert.equal(s.status, "reveal-rejected");
  assert.equal(s.revealed, false);
  assert.equal(s.view, "none");
});

test("examine with no selection is rejected", () => {
  const s = createProjectorState().examine();
  assert.equal(s.status, "examine-rejected");
  assert.equal(s.view, "none");
});

test("compare with 0 or 1 target is rejected and compare state is unchanged", () => {
  const p = createProjectorState();
  for (const req of [
    undefined,
    {},
    { mode: "layers", passage: 2, layerA: "latin1541" },
    { mode: "layers", passage: 2, layerA: "modern", layerB: "modern" },
    { mode: "layers", passage: null, layerA: "latin1541", layerB: "modern" },
    { mode: "passages", layer: "modern", passageA: 4 },
    { mode: "passages", layer: "modern", passageA: 4, passageB: 4 },
    { mode: "passages", layer: "nope", passageA: 1, passageB: 2 },
  ]) {
    const s = p.compare(req);
    assert.equal(s.status, "compare-incomplete");
    assert.equal(s.compare, null);
  }
  p.select(1);
  p.compare({ mode: "layers", passage: 1, layerA: "latin1541", layerB: "modern" });
  const kept = p.getState().compare;
  const s = p.compare({ mode: "passages", layer: "modern" });
  assert.equal(s.status, "compare-incomplete");
  assert.deepEqual(s.compare, kept);
});

test("selecting a new passage while revealed moves the hologram to it", () => {
  const p = createProjectorState();
  p.select(2);
  p.reveal();
  const s = p.select(9);
  assert.equal(s.revealed, true);
  assert.equal(s.view, "hologram");
  assert.equal(s.selectedPassage, 9);
});

test("selecting a new passage resets zoom; reselecting the same one keeps it", () => {
  const p = createProjectorState();
  p.select(4);
  p.reveal();
  p.enlarge("in");
  p.enlarge("in");
  assert.equal(p.select(4).zoomLevel, DEFAULT_ZOOM_INDEX + 2);
  assert.equal(p.select(5).zoomLevel, DEFAULT_ZOOM_INDEX);
});

test("every attempt notifies subscribers, including rejections; unsubscribe stops it", () => {
  const p = createProjectorState();
  const seen = [];
  const off = p.subscribe((s) => seen.push([s.lastAction, s.status]));
  p.select(0);
  p.reveal();
  p.select(3);
  p.reveal();
  p.enlarge("in");
  p.examine();
  p.compare({});
  off();
  p.select(1);
  assert.deepEqual(seen, [
    ["select", "select-rejected"],
    ["reveal", "reveal-rejected"],
    ["select", "ok"],
    ["reveal", "ok"],
    ["enlarge", "ok"],
    ["examine", "ok"],
    ["compare", "compare-incomplete"],
  ]);
});

test("subscribers get snapshots they cannot use to change the projector", () => {
  const p = createProjectorState();
  p.select(1);
  p.compare({ mode: "layers", passage: 1, layerA: "modern", layerB: "latin1541" });
  const s = p.getState();
  s.selectedPassage = 99;
  s.compare.targets[0].passage = 99;
  assert.equal(p.getState().selectedPassage, 1);
  assert.equal(p.getState().compare.targets[0].passage, 1);
});

test("Projector_State makes no reference to document or window", () => {
  const text = fs.readFileSync(path.join(REPO, "src/projector/projector-state.mjs"), "utf8");
  const code = text.replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\b(document|window|globalThis|localStorage|setTimeout)\b/);
  assert.doesNotMatch(code, /^\s*import\b/m);
});

// ---------- properties ----------

test("Feature: scroll-projector, Property 2: selection stays in bounds", () => {
  repeat(200, (rng) => {
    const p = createProjectorState();
    const before = rng.bool() ? p.select(rng.int(1, 15)).selectedPassage : null;
    const n = rng.int(-50, 65);
    const s = p.select(n);
    const ok = n >= 1 && n <= 15;
    assert.equal(s.selectedPassage, ok ? n : before);
    assert.equal(s.status, ok ? "ok" : "select-rejected");
  });
  for (const bad of [1.5, NaN, "3", null, undefined, Infinity]) {
    assert.equal(createProjectorState().select(bad).status, "select-rejected");
  }
});

test("Feature: scroll-projector, Property 3: zoom stays in bounds and clamps", () => {
  const max = ZOOM_STEPS.length - 1;
  repeat(200, (rng) => {
    const p = createProjectorState();
    p.select(rng.int(1, 15));
    p.reveal();
    const len = rng.int(1, 30);
    for (let i = 0; i < len; i++) {
      const dir = rng.pick(["in", "out"]);
      const prev = p.getState().zoomLevel;
      const s = p.enlarge(dir);
      assert.ok(s.zoomLevel >= 0 && s.zoomLevel <= max);
      if (dir === "in") assert.equal(s.zoomLevel, Math.min(max, prev + 1));
      else assert.equal(s.zoomLevel, Math.max(0, prev - 1));
    }
  });
});

function randomCompare(rng) {
  if (rng.bool()) {
    const [a, b] = rng.shuffle(COMPARE_LAYERS).slice(0, 2);
    return [{ mode: "layers", passage: rng.int(1, 15), layerA: a, layerB: b }, (r) => ({ ...r, layerA: r.layerB, layerB: r.layerA })];
  }
  const a = rng.int(1, 15);
  let b = rng.int(1, 14);
  if (b >= a) b += 1;
  return [{ mode: "passages", layer: rng.pick(COMPARE_LAYERS), passageA: a, passageB: b }, (r) => ({ ...r, passageA: r.passageB, passageB: r.passageA })];
}

test("Feature: scroll-projector, Property 4: compare is order-independent", () => {
  repeat(200, (rng) => {
    const [req, swap] = randomCompare(rng);
    const one = createProjectorState().compare(req);
    const two = createProjectorState().compare(swap(req));
    assert.equal(one.status, "ok");
    assert.equal(one.compare.mode, req.mode);
    assert.deepEqual(one.compare.targets, two.compare.targets);
    assert.deepEqual(normalizeCompare(req), normalizeCompare(swap(req)));
  });
});

test("Feature: scroll-projector, Property 5: state invariants hold under random action sequences", () => {
  repeat(150, (rng) => {
    const p = createProjectorState();
    const len = rng.int(1, 50);
    for (let i = 0; i < len; i++) {
      const action = rng.pick(["select", "reveal", "enlarge", "examine", "compare"]);
      let s;
      if (action === "select") s = p.select(rng.int(-5, 20));
      else if (action === "reveal") s = p.reveal();
      else if (action === "examine") s = p.examine();
      else if (action === "enlarge") s = p.enlarge(rng.pick(["in", "out"]));
      else s = p.compare(rng.bool(0.7) ? randomCompare(rng)[0] : { mode: "layers", passage: rng.int(-2, 18), layerA: "modern" });
      assert.ok(s.selectedPassage === null || (Number.isInteger(s.selectedPassage) && s.selectedPassage >= 1 && s.selectedPassage <= 15));
      assert.ok(Number.isInteger(s.zoomLevel) && s.zoomLevel >= 0 && s.zoomLevel < ZOOM_STEPS.length);
      assert.ok(s.compare === null || s.compare.targets.length === 2);
      assert.ok(STATUSES.includes(s.status));
      assert.ok(VIEWS.includes(s.view));
      if (s.revealed) assert.notEqual(s.selectedPassage, null);
      assert.deepEqual(s, p.getState());
    }
  });
});
