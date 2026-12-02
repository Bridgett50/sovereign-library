// R1 and R3: the veiled background and the papyrus grain keep every text pair readable.
// The check does not decode the WebP. The lightest pixel the art can have is white, so a ratio
// that passes against the veil over white passes against every pixel.
import test from "node:test";
import assert from "node:assert/strict";
import { COLORS, TEXT_PAIRS, contrastRatio } from "../src/projector/colors.mjs";
import { readRepoFile } from "./fixtures/repo.mjs";
import { declValue, ruleBodies, rgbaLayers, compositeOver } from "./fixtures/css-parse.mjs";

const css = readRepoFile("styles/library.css");
const NIGHT_RGB = [7, 11, 10];
const hex2 = (n) => n.toString(16).padStart(2, "0");
const grayHex = (g) => `#${hex2(g)}${hex2(g)}${hex2(g)}`;
const bodyText = () => ruleBodies(css, ".sheet").map((r) => r.body).join("\n");

// Ratios of the 16 TEXT_PAIRS before this feature (parchmentEdge was #dcc38f), computed then and frozen.
const FROZEN_RATIOS = {
  "text/night": 16.219406386674542,
  "muted/night": 11.521527571929159,
  "text/panel": 14.450768342110935,
  "muted/panel": 10.26516765903222,
  "gold/panel": 10.388425334578418,
  "emerald/panel": 9.772913471131613,
  "holoText/holoBg": 17.2556618716456,
  "holoLabel/holoBg": 12.615941376709051,
  "gold/holoBg": 11.220614139458982,
  "ink/parchment": 12.634182715641074,
  "ink/parchmentEdge": 9.639623723950644,
  "inkSoft/parchmentEdge": 6.219689461205639,
  "rubric/parchmentEdge": 5.2967013556993106,
  "ink/parchmentLit": 13.466852443739056,
  "inkSoft/parchmentLit": 8.689098518630527,
  "rubric/parchmentLit": 7.399655592212455,
};
const OLD_COLORS = {
  night: "#070b0a", panel: "#101b17", text: "#f1e8d2", muted: "#cfc5ab", gold: "#e3c46b", emerald: "#5fd6a4",
  holoBg: "#03130d", holoText: "#dcfbea", holoLabel: "#7fe6b8", parchment: "#efe0bb", parchmentEdge: "#dcc38f",
  parchmentLit: "#e3ecc9", ink: "#2a1c0d", inkSoft: "#53391b", rubric: "#862711",
};

test("veil: --veil is 0.84, inside 0.78 to 0.88, and the body paints it over bg-chamber.webp, fixed", () => {
  const veil = Number(declValue(css, "--veil"));
  assert.ok(Number.isFinite(veil));
  assert.ok(veil >= 0.78 && veil <= 0.88, `veil ${veil}`);
  assert.equal(veil, 0.84);
  const body = ruleBodies(css, "body").map((r) => r.body).join("\n");
  assert.match(body, /var\(--veil\)/);
  assert.match(body, /url\("\.\.\/assets\/art\/bg-chamber\.webp"\)/);
  assert.match(body, /background-attachment:\s*fixed/);
  assert.match(body, /background-color:\s*var\(--night\)/);
});

test("veil: page text colors reach 4.5:1 for every veil in range and every gray pixel; white pixel reaches 6.5:1", () => {
  for (let v = 78; v <= 88; v++) {
    const veil = v / 100;
    for (let gray = 0; gray <= 255; gray += 15) {
      const bg = compositeOver(grayHex(gray), [[NIGHT_RGB, veil]]);
      for (const fg of ["text", "muted", "gold", "emerald"]) {
        const r = contrastRatio(COLORS[fg], bg);
        assert.ok(r >= 4.5, `${fg} on veil ${veil} over gray ${gray}: ${r.toFixed(2)}`);
      }
    }
  }
  const worst = compositeOver("#ffffff", [[NIGHT_RGB, Number(declValue(css, "--veil"))]]);
  for (const fg of ["text", "muted"]) {
    const r = contrastRatio(COLORS[fg], worst);
    assert.ok(r >= 6.5, `${fg} on the brightest pixel: ${r.toFixed(2)}`);
  }
});

test("grain: the layers add up to at most 0.11 and ink stays readable at full coverage on every parchment tone", () => {
  const grain = declValue(css, "--papyrus-grain");
  assert.ok(grain, "--papyrus-grain is declared");
  const layers = rgbaLayers(grain);
  assert.ok(layers.length >= 1);
  const total = layers.reduce((sum, [, a]) => sum + a, 0);
  assert.ok(total <= 0.11 + 1e-9, `grain budget ${total}`);
  for (const base of ["parchment", "parchmentEdge", "parchmentLit"]) {
    const bg = compositeOver(COLORS[base], layers);
    assert.ok(contrastRatio(COLORS.ink, bg) >= 7, `ink on grained ${base}`);
    assert.ok(contrastRatio(COLORS.inkSoft, bg) >= 4.8, `inkSoft on grained ${base}`);
    assert.ok(contrastRatio(COLORS.rubric, bg) >= 4.8, `rubric on grained ${base}`);
  }
  assert.match(bodyText(), /var\(--papyrus-grain\)/, ".sheet uses the grain");
});

test("palette: no text pair is lower than before, all are at least 4.5, and only parchmentEdge changed", () => {
  assert.equal(TEXT_PAIRS.length, 16);
  for (const [fg, bg] of TEXT_PAIRS) {
    const ratio = contrastRatio(COLORS[fg], COLORS[bg]);
    const before = FROZEN_RATIOS[`${fg}/${bg}`];
    assert.ok(before !== undefined, `${fg}/${bg} has a frozen value`);
    assert.ok(ratio >= before - 1e-9, `${fg} on ${bg}: ${ratio.toFixed(3)} < ${before.toFixed(3)}`);
    assert.ok(ratio >= 4.5, `${fg} on ${bg}: ${ratio.toFixed(3)}`);
  }
  const changed = Object.keys(OLD_COLORS).filter((k) => COLORS[k] !== OLD_COLORS[k]);
  assert.deepEqual(changed, ["parchmentEdge"]);
  assert.equal(COLORS.parchmentEdge, "#e2cb9b");
  assert.deepEqual(Object.keys(COLORS).sort(), Object.keys(OLD_COLORS).sort());
  for (const k of ["ink", "inkSoft", "rubric", "parchment", "parchmentLit"]) assert.equal(COLORS[k], OLD_COLORS[k], k);
});

test("edge: at least six deckle rows including periods 23 px and 29 px, and a rim of at most 2 px", () => {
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
  for (const l of lengths) assert.ok(Math.abs(parseFloat(l)) <= 2, `rim length ${l}`);
  assert.match(sheet, /var\(--papyrus-rim\)/);
});
