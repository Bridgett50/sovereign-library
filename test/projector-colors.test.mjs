import test from "node:test";
import assert from "node:assert/strict";
import { COLORS, TEXT_PAIRS, contrastRatio } from "../src/projector/colors.mjs";
import { readRepoFile } from "./fixtures/repo.mjs";

const kebab = (s) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

test("every mirrored color matches its custom property in styles/library.css", () => {
  const css = readRepoFile("styles/library.css");
  const root = /:root\s*{([^}]*)}/.exec(css)[1];
  for (const [name, hex] of Object.entries(COLORS)) {
    const m = new RegExp(`--${kebab(name)}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(root);
    assert.ok(m, `--${kebab(name)} is defined`);
    assert.equal(m[1].toLowerCase(), hex, `--${kebab(name)}`);
  }
});

test("contrastRatio matches known WCAG values", () => {
  assert.ok(Math.abs(contrastRatio("#000000", "#ffffff") - 21) < 1e-9);
  assert.ok(Math.abs(contrastRatio("#777777", "#ffffff") - 4.48) < 0.01);
});

test("every body-text pair reaches 4.5:1 (WCAG AA)", () => {
  for (const [fg, bg, where] of TEXT_PAIRS) {
    const ratio = contrastRatio(COLORS[fg], COLORS[bg]);
    assert.ok(ratio >= 4.5, `${where}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
  }
});
