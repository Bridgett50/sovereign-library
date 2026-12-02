// Manuscript-room restyle: sunlit limestone room, real papyrus texture, WCAG AA text pairs.
// Page text on the wall sits on a pale limestone card (header, intro, bench, footer) in dark ink. Panel text sits on --holo-bg.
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

test("room: the body paints the sunlit limestone room (bg-chamber.webp) fixed, with no dark veil over it", () => {
  assert.equal(declValue(css, "--veil"), null, "the dark veil is gone");
  const body = ruleBodies(css, "body").map((r) => r.body).join("\n");
  assert.match(body, /url\("\.\.\/assets\/art\/bg-chamber\.webp"\)/);
  assert.doesNotMatch(body, /rgba\(\s*16\s*,\s*12\s*,\s*8/, "nothing dark is laid over the room");
  assert.match(body, /background-attachment:\s*fixed/);
  assert.match(body, /background-color:\s*var\(--limestone\)/);
  const limestone = declValue(css, "--limestone");
  assert.ok(limestone && contrastRatio("#2f2113", limestone) >= 7, "wall ink on limestone");
});

test("wall: header, intro, bench and footer are pale limestone washes with dark ink at AA", () => {
  for (const sel of [".site-header", ".intro", ".bench", ".site-footer"]) {
    const body = joined(sel);
    assert.match(body, /rgba\(\s*24[0-9]\s*,\s*2[0-9]{2}\s*,\s*2[0-9]{2}\s*,/, `${sel} has the pale limestone wash`);
    assert.doesNotMatch(body, /rgba\(\s*16\s*,\s*12\s*,\s*8\s*,/, `${sel} is not dark`);
  }
  // the thinnest wash is the header's 0.72 at the bottom of its fade; compare against a worst-case darker wall tone.
  const wall = compositeOver("#cdbd9f", [[[244, 235, 215], 0.72]]);
  for (const ink of ["#2f2113", "#4d3820"]) assert.ok(contrastRatio(ink, wall) >= 4.5, `${ink} on the thinnest wall wash`);
  assert.ok(contrastRatio("#862711", "#efe4cf") >= 4.5, "rubric on limestone");
});

test("papyrus: the sheet is the real fibre texture (papyrus-sheet.webp), ink-safe, with a torn-edge filter and no rollers or CSS grain", () => {
  const before = ruleBodies(css, ".sheet::before").map((r) => r.body).join("\n");
  assert.match(before, /url\("\.\.\/assets\/art\/papyrus-sheet\.webp"\)/);
  assert.match(before, /filter:\s*url\(#papyrus-tear\)/);
  const html = readRepoFile("index.html");
  assert.match(html, /<filter id="papyrus-tear"/);
  assert.match(html, /<feDisplacementMap/);
  assert.doesNotMatch(html, /roller|class="rod"|class="knob/);
  assert.doesNotMatch(css, /\.roller|\.rod\b|\.knob/);
  // Fallback colour plus the light wash must keep every ink readable (the file itself averages a little lighter than this).
  const fallback = declValue(`.x { ${before} }`, "background-color");
  assert.ok(fallback);
  const bg = compositeOver(fallback.trim(), [[[255, 244, 214], 0.3]]);
  assert.ok(contrastRatio(COLORS.ink, bg) >= 7, "ink on papyrus");
  assert.ok(contrastRatio(COLORS.inkSoft, bg) >= 4.8, "inkSoft on papyrus");
  assert.ok(contrastRatio(COLORS.rubric, bg) >= 4.5, "rubric on papyrus");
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

test("edge: the papyrus bleeds past the text box so the displaced torn edge never touches the text", () => {
  const before = ruleBodies(css, ".sheet::before").map((r) => r.body).join("\n");
  const m = before.match(/inset:\s*(-?[\d.]+)rem\s+(-?[\d.]+)rem/);
  assert.ok(m, "inset declared");
  assert.ok(Number(m[1]) < 0 && Number(m[2]) < 0, "negative inset: the sheet is larger than its box");
  const inner = ruleBodies(css, ".sheet-inner").map((r) => r.body).join("\n");
  assert.match(inner, /padding:\s*2\.5rem/, "text is inset well inside the torn edge");
  const html = readRepoFile("index.html");
  const scale = [...html.matchAll(/<feDisplacementMap[^>]*scale="(\d+)"/g)].map((x) => Number(x[1]));
  assert.ok(scale.length >= 2 && Math.max(...scale) >= 24, `two displacement passes, wide one >= 24px (${scale})`);
});
