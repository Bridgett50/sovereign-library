// Warm palette restyle: veiled limestone room, visible papyrus grain, WCAG AA text pairs.
// Page text on the room sits on a scrim (header, intro, footer). Panel text sits on --panel / --holo-bg.
import test from "node:test";
import assert from "node:assert/strict";
import { COLORS, TEXT_PAIRS, contrastRatio } from "../src/projector/colors.mjs";
import { readRepoFile } from "./fixtures/repo.mjs";
import { declValue, ruleBodies, rgbaLayers, compositeOver } from "./fixtures/css-parse.mjs";

const css = readRepoFile("styles/library.css");
const NIGHT_RGB = [16, 12, 8];
const hex2 = (n) => n.toString(16).padStart(2, "0");
const grayHex = (g) => `#${hex2(g)}${hex2(g)}${hex2(g)}`;
const bodyText = () => ruleBodies(css, ".sheet").map((r) => r.body).join("\n");
const joined = (sel) => ruleBodies(css, sel).map((r) => r.body).join("\n");

test("veil: --veil is 0.50, inside 0.42 to 0.58, and the body paints it over bg-chamber.webp, fixed", () => {
  const veil = Number(declValue(css, "--veil"));
  assert.ok(Number.isFinite(veil));
  assert.ok(veil >= 0.42 && veil <= 0.58, `veil ${veil}`);
  assert.equal(veil, 0.50);
  const body = ruleBodies(css, "body").map((r) => r.body).join("\n");
  assert.match(body, /var\(--veil\)/);
  assert.match(body, /url\("\.\.\/assets\/art\/bg-chamber\.webp"\)/);
  assert.match(body, /background-attachment:\s*fixed/);
  assert.match(body, /background-color:\s*var\(--night\)/);
});

test("scrim: header, intro and footer have an umber wash so page text stays readable on the lighter room", () => {
  for (const sel of [".site-header", ".intro", ".site-footer"]) {
    const body = joined(sel);
    assert.match(body, /rgba\(\s*16\s*,\s*12\s*,\s*8\s*,/, `${sel} has the umber scrim`);
  }
  // A conservative scrim of 0.85 over white (the lightest the art can be) keeps body text and gold titles at 4.5:1.
  const bg = compositeOver("#ffffff", [[NIGHT_RGB, 0.85]]);
  for (const fg of ["text", "muted", "gold"]) {
    const r = contrastRatio(COLORS[fg], bg);
    assert.ok(r >= 4.5, `${fg} on intro-strength scrim over white: ${r.toFixed(2)}`);
  }
});

test("grain: the layers add up to at most 0.20 and ink stays readable at full coverage on every parchment tone", () => {
  const grain = declValue(css, "--papyrus-grain");
  assert.ok(grain, "--papyrus-grain is declared");
  const layers = rgbaLayers(grain);
  assert.ok(layers.length >= 1);
  const total = layers.reduce((sum, [, a]) => sum + a, 0);
  assert.ok(total <= 0.20 + 1e-9, `grain budget ${total}`);
  assert.ok(total >= 0.16, `grain should be clearly visible, got ${total}`);
  for (const base of ["parchment", "parchmentEdge", "parchmentLit"]) {
    const bg = compositeOver(COLORS[base], layers);
    assert.ok(contrastRatio(COLORS.ink, bg) >= 7, `ink on grained ${base}`);
    assert.ok(contrastRatio(COLORS.inkSoft, bg) >= 4.8, `inkSoft on grained ${base}`);
    assert.ok(contrastRatio(COLORS.rubric, bg) >= 4.8, `rubric on grained ${base}`);
  }
  assert.match(bodyText(), /var\(--papyrus-grain\)/, ".sheet uses the grain");
});

test("palette: every text pair is at least 4.5:1 and there is no emerald/teal token", () => {
  assert.equal(TEXT_PAIRS.length, 15);
  for (const [fg, bg, where] of TEXT_PAIRS) {
    const ratio = contrastRatio(COLORS[fg], COLORS[bg]);
    assert.ok(ratio >= 4.5, `${where}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
  }
  assert.ok(!("emerald" in COLORS));
  assert.equal(declValue(css, "--emerald"), null);
  assert.doesNotMatch(css, /#5fd6a4|#7fe6b8|#dcfbea|#03130d/i);
  assert.equal(COLORS.gold, "#c9a24a");
  assert.equal(COLORS.night, "#100c08");
  assert.equal(COLORS.panel, "#1a1410");
  assert.equal(COLORS.parchmentLit, "#f4e6c0");
  assert.equal(COLORS.rubric, "#862711");
});

test("edge: at least six deckle rows including periods 23 px and 29 px, and a rim of at most 6 px", () => {
  const sheet = bodyText();
  for (const prop of ["-webkit-mask", "mask"]) {
    const value = declValue(`.x { ${sheet} }`, prop);
    assert.ok(value, `.sheet has ${prop}`);
    const bites = (value.match(/radial-gradient\(/g) ?? []).length;
    assert.ok(bites >= 6, `${prop}: ${bites} bite rows`);
    const periods = [...value.matchAll(/\/\s*\d+px\s+(\d+)px\s+repeat-y/g)].map((m) => Number(m[1]));
    for (const p of [23, 29]) assert.ok(periods.includes(p), `${prop} has period ${p}px (${periods})`);
  }
  const rim = declValue(css, "--papyrus-rim");
  assert.ok(rim, "--papyrus-rim is declared");
  const lengths = rim.replace(/rgba?\([^)]*\)/g, "").match(/-?[\d.]+px/g) ?? [];
  assert.ok(lengths.length >= 1);
  for (const l of lengths) assert.ok(Math.abs(parseFloat(l)) <= 6, `rim length ${l}`);
  assert.match(sheet, /var\(--papyrus-rim\)/);
});
