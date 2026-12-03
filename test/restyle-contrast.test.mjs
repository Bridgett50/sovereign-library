// Manuscript-room restyle: sunlit limestone room, real papyrus texture, WCAG AA text pairs.
// Page text on the wall sits on a pale limestone card (header, intro, bench, footer) in dark ink. Panel text sits on --holo-bg.
import test from "node:test";
import assert from "node:assert/strict";
import { COLORS, TEXT_PAIRS, contrastRatio } from "../src/projector/colors.mjs";
import fs from "node:fs";
import path from "node:path";
import { REPO, readRepoFile } from "./fixtures/repo.mjs";
import { declValue, ruleBodies, rgbaLayers, compositeOver } from "./fixtures/css-parse.mjs";

const css = readRepoFile("styles/library.css");
const NIGHT_RGB = [16, 12, 8];
const hex2 = (n) => n.toString(16).padStart(2, "0");
const grayHex = (g) => `#${hex2(g)}${hex2(g)}${hex2(g)}`;
const bodyText = () => ruleBodies(css, ".sheet").map((r) => r.body).join("\n");
const joined = (sel) => ruleBodies(css, sel).map((r) => r.body).join("\n");

test("room: the fixed room picture is bg-chamber.webp, anchored at the bottom, with no dark veil over it", () => {
  assert.equal(declValue(css, "--veil"), null, "the dark veil is gone");
  const room = ruleBodies(css, ".room-art").map((r) => r.body).join("\n");
  assert.match(room, /url\("\.\.\/assets\/art\/bg-chamber\.webp"\)/);
  assert.match(room, /bottom:\s*0/, "the ledge and linen stay at the bottom of the window");
  assert.doesNotMatch(room, /rgba\(\s*16\s*,\s*12\s*,\s*8/, "nothing dark is laid over the room");
  const night = ruleBodies(css, ".night").map((r) => r.body).join("\n");
  assert.match(night, /position:\s*fixed/);
  const body = ruleBodies(css, "body").map((r) => r.body).join("\n");
  assert.match(body, /background-color:\s*var\(--limestone\)/, "limestone is the fallback if the picture does not load");
  const limestone = declValue(css, "--limestone");
  assert.ok(limestone && contrastRatio("#2f2113", limestone) >= 7, "wall ink on limestone");
});

test("wall: header, Source notes panel (intro + projector) and footer are pale washes with dark ink at AA", () => {
  for (const sel of [".site-header", ".intro", ".projector", ".site-footer"]) {
    const body = joined(sel);
    assert.match(body, /rgba\(\s*24[0-9]\s*,\s*2[0-9]{2}\s*,\s*2[0-9]{2}\s*,/, `${sel} has the pale limestone wash`);
    assert.doesNotMatch(body, /rgba\(\s*16\s*,\s*12\s*,\s*8\s*,/, `${sel} is not dark`);
  }
  // the thinnest header wash is its 0.55 near the bottom of the fade; compare against a worst-case darker wall tone.
  const wall = compositeOver("#cdbd9f", [[[244, 236, 220], 0.55]]);
  for (const ink of ["#2f2113", "#4d3820"]) assert.ok(contrastRatio(ink, wall) >= 4.5, `${ink} on the thinnest wall wash`);
  assert.ok(contrastRatio("#862711", "#efe4cf") >= 4.5, "rubric on limestone");
  // the panel's own text tokens
  assert.ok(contrastRatio(COLORS.holoText, COLORS.holoBg) >= 7);
  assert.ok(contrastRatio(COLORS.goldInk, COLORS.holoBg) >= 4.5);
});

test("buttons: pale outlined pills with dark ink; the guide pills are dark with cream text, all at AA", () => {
  const btn = joined(".btn");
  assert.match(btn, /color:\s*var\(--wall-ink\)/);
  assert.match(btn, /#fdf8ea/);
  assert.ok(contrastRatio("#2f2113", "#efe5cd") >= 7, "ink on the darker end of the pale pill");
  const lumina = joined(".btn-lumina");
  assert.match(lumina, /#fff3d8/);
  assert.ok(contrastRatio("#fff3d8", "#35230f") >= 7, "cream on the dark pill");
  assert.ok(contrastRatio("#f3d98a", "#2a1c0d") >= 7, "gold on the row guide pill");
});

test("papyrus: the sheet is the mockup's own fragment (papyrus-sheet.webp, alpha tears, tall cut on phones), ink-safe under a light wash", () => {
  const before = ruleBodies(css, ".sheet::before").map((r) => r.body).join("\n");
  assert.match(before, /url\("\.\.\/assets\/art\/papyrus-sheet\.webp"\)/);
  assert.doesNotMatch(before, /filter:\s*url\(/, "the torn edges are in the picture's alpha, not an SVG filter");
  assert.match(css, /papyrus-tall\.webp/);
  for (const f of ["papyrus-sheet.webp", "papyrus-tall.webp"]) {
    const buf = fs.readFileSync(path.join(REPO, "assets/art", f));
    const vp8x = buf.indexOf("VP8X");
    assert.ok(vp8x > 0 || buf.indexOf("ALPH") > 0, `${f} is extended WebP`);
    assert.ok(buf.indexOf("ALPH") > 0 || (vp8x > 0 && (buf[vp8x + 8] & 0x10) !== 0), `${f} carries an alpha channel (real cut-outs)`);
  }
  const html = readRepoFile("index.html");
  assert.doesNotMatch(html, /<filter\b|feDisplacementMap/);
  assert.doesNotMatch(html, /roller|class="rod"|class="knob/);
  assert.doesNotMatch(css, /\.roller|\.rod\b|\.knob/);
  // The tones come from the real WebP files: scripts/papyrus-tone.py decodes them (node cannot) and writes
  // test/fixtures/papyrus-tone.json; test/restyle-papyrus-tone.test.mjs fails if a file changes without a re-measure.
  // The wash is read from the stylesheet, and the ink colours from the .sheet rule, so editing any of them is tested.
  const wash = ruleBodies(css, ".sheet-inner").map((r) => r.body).join("\n");
  const tones = JSON.parse(readRepoFile("test/fixtures/papyrus-tone.json")).files;
  const washStops = [...wash.matchAll(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\)\s*(\d+%)?/g)].map((m) => ({ rgb: [+m[1], +m[2], +m[3]], alpha: +m[4], at: m[5] }));
  const holding = washStops.filter((s) => s.at !== "100%");
  assert.ok(holding.length >= 2, "the wash has stops that cover the text area");
  const thinnest = holding.reduce((a, b) => (b.alpha < a.alpha ? b : a));
  const sheetBody = ruleBodies(css, ".sheet").map((r) => r.body).join("\n");
  const inks = { ink: declValue(css, "--ink"), "ink-soft": sheetBody.match(/--ink-soft:\s*(#[0-9a-f]{6})/i)[1], rubric: sheetBody.match(/--rubric:\s*(#[0-9a-f]{6})/i)[1] };
  for (const [file, info] of Object.entries(tones)) {
    const bg = compositeOver(info.darkest, [[thinnest.rgb, thinnest.alpha]]);
    for (const [name, ink] of Object.entries(inks)) {
      assert.ok(contrastRatio(ink, bg) >= 4.5, `${name} ${ink} on the darkest 0.5% of ${file} (${info.darkest}) under the ${thinnest.alpha} wash is ${contrastRatio(ink, bg).toFixed(2)}:1`);
    }
  }
  assert.ok(thinnest.alpha <= 0.34, "the wash is light: the papyrus keeps its golden-brown colour behind the text");
  for (const base of ["parchment", "parchmentEdge", "parchmentLit"]) {
    assert.ok(contrastRatio(COLORS.ink, COLORS[base]) >= 7, `ink on ${base}`);
    assert.ok(contrastRatio(COLORS.rubric, COLORS[base]) >= 4.8, `rubric on ${base}`);
  }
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

test("layout: menu | papyrus | Source notes on wide screens, tabs and papyrus first on phones, projector device not boxed", () => {
  const html = readRepoFile("index.html");
  assert.match(html, /<nav class="material-menu"/);
  for (const m of ["papyrus", "parchment", "scroll"]) assert.match(html, new RegExp(`data-material="${m}"`));
  assert.match(html, /Manuscript study · illustrative facsimile/);
  assert.match(css, /grid-template-columns:\s*8\.2rem minmax\(0, 1fr\) 21rem/);
  assert.match(css, /\.projector > \.beam, \.projector-device \{ display: none; \}/, "the panel has no dark device box");
  const small = css.slice(css.lastIndexOf("@media (max-width: 1099px)"));
  assert.match(small.slice(0, 2600), /\.scroll \{ order: -2; \}/, "papyrus before the notes on phones");
  assert.match(small.slice(0, 2600), /\.intro \.path \{ order: -3;/, "the 1-2-3 path sits above the sheet on phones");
  assert.match(small.slice(0, 2600), /\.material-menu \{ order: 2;/, "the material tabs step back to after the sheet on phones");
});
