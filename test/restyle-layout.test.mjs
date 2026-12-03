// R1, R2, R4, R5: the brass projector sprite, the lens glow, the beam levels, small screens, reduced
// motion, and the untouched first screen. Static checks on the real stylesheet and index.html.
import test from "node:test";
import assert from "node:assert/strict";
import { readRepoFile } from "./fixtures/repo.mjs";
import { parseRules, ruleBodies, declValue } from "./fixtures/css-parse.mjs";

const css = readRepoFile("styles/library.css");
const html = readRepoFile("index.html");
const rules = parseRules(css);

const SPRITE_URL = 'url("../assets/art/brass-projector.webp")';
const HOLD = (body) => (name) => {
  const m = new RegExp(`(?<![-\\w])${name}\\s*:\\s*([^;]+)`).exec(body);
  return m ? m[1].trim() : null;
};
const topLevel = (selector) => ruleBodies(css, selector).filter((r) => r.context.length === 0);
const inContext = (selector, ctx) => ruleBodies(css, selector).filter((r) => r.context.some((c) => c === ctx));
const opacityOf = (rule) => Number(HOLD(rule.body)("opacity"));

test("sprite: .projector-device draws the brass projector, keeps its aspect ratio, ignores the pointer, is not transformed", () => {
  const [rule] = topLevel(".projector-device");
  assert.ok(rule, ".projector-device rule");
  const get = HOLD(rule.body);
  assert.ok(get("background")?.includes(SPRITE_URL), "background uses the sprite");
  assert.match(get("aspect-ratio"), /^385\s*\/\s*350$/);
  assert.equal(get("pointer-events"), "none");
  assert.equal(get("width"), "var(--sprite-w)");
  assert.equal(get("transform"), null, "not mirrored or rotated");
  assert.doesNotMatch(rule.body, /(?<![-\w])(rotate|scaleX|scale)\(/);
  for (const r of ruleBodies(css, ".projector-device::before")) {
    assert.doesNotMatch(r.body, /background|gradient/, "the old CSS housing is gone");
  }
});

test("sprite: sits at the right end (auto left margin) with the lens at its left edge", () => {
  const [rule] = topLevel(".projector-device");
  assert.match(HOLD(rule.body)("margin"), /auto$/, "right-aligned by an auto left margin");
  const [lens] = topLevel(".lens");
  const get = HOLD(lens.body);
  assert.equal(get("left"), "4.2%");
  assert.equal(get("top"), "43.9%");
});

test("small screens: sprite at most 7.5rem at 480px, hidden at 340px with the apex centred", () => {
  const narrow = inContext(":root", "@media (max-width: 480px)")[0];
  assert.ok(narrow, ":root override at 480px");
  const w = /--sprite-w:\s*([\d.]+)rem/.exec(narrow.body);
  assert.ok(w && Number(w[1]) <= 7.5, `--sprite-w at 480px is ${w?.[1]}rem`);
  // on a phone the sprite is centred above the controls and the apex follows the lens
  assert.match(narrow.body, /--lens-x:\s*calc\(50%/, "apex re-anchored to the centre at 480px");
  const centred = inContext(".projector-device", "@media (max-width: 480px)")[0];
  assert.ok(centred, ".projector-device override at 480px");
  assert.match(HOLD(centred.body)("margin"), /^0 auto\b/, "centred at 480px");
  const tiny = inContext(":root", "@media (max-width: 340px)")[0];
  assert.ok(tiny, ":root override at 340px");
  assert.match(tiny.body, /--lens-x:\s*50%/);
  const hide = inContext(".projector-device", "@media (max-width: 340px)")[0];
  assert.ok(hide && /display:\s*none/.test(hide.body), "sprite hidden at 340px");
});

test("lens: a glow only, no box-shadow ring, fixed opacity levels 0.55, 0.85 and 1", () => {
  for (const r of ruleBodies(css, ".lens")) assert.doesNotMatch(r.body, /box-shadow/, "no ring");
  const [base] = topLevel(".lens");
  const chosen = topLevel('body[data-selection="chosen"] .lens')[0];
  const shown = topLevel('body:not([data-view="none"]) .lens')[0];
  assert.deepEqual([base, chosen, shown].map(opacityOf), [0.55, 0.85, 1]);
});

test("beam: the apex is the lens, the haze is a masked ::before inside @supports, levels 0.35, 0.60, 0.90", () => {
  const [beam] = topLevel(".projector > .beam");
  assert.ok(beam, ".projector > .beam rule");
  const clip = HOLD(beam.body)("clip-path");
  assert.ok(clip.startsWith("polygon(var(--lens-x) 0"), clip);
  const haze = ruleBodies(css, ".projector > .beam::before");
  assert.ok(haze.length >= 1, "haze rule");
  for (const r of haze) {
    assert.ok(r.context.some((c) => c.startsWith("@supports")), "haze is inside @supports");
    const get = HOLD(r.body);
    assert.ok(get("mask")?.includes("lantern-beam.webp"), "mask");
    assert.ok(get("-webkit-mask")?.includes("lantern-beam.webp"), "-webkit-mask");
  }
  const chosen = topLevel('body[data-selection="chosen"] .beam')[0];
  const shown = topLevel('body:not([data-view="none"]) .beam')[0];
  assert.ok(chosen && shown, "two level rules keyed to the body attributes");
  const levels = [beam, chosen, shown].map(opacityOf);
  assert.deepEqual(levels, [0.35, 0.6, 0.9]);
  assert.ok(levels[0] < levels[1] && levels[1] < levels[2]);
  // the revealed rule comes after the chosen rule, so it wins when both match
  const at = (sel) => rules.findIndex((r) => r.selectors.includes(sel) && r.context.length === 0);
  assert.ok(at('body:not([data-view="none"]) .beam') > at('body[data-selection="chosen"] .beam'));
});

test("reduced motion: every animated or transitioned selector of this feature is switched off", () => {
  const FEATURE = [".projector > .beam", ".projector > .beam::before", ".lens", ".projector-device", ".night::after"];
  const reduced = rules.filter((r) => r.context.includes("@media (prefers-reduced-motion: reduce)"));
  const stopsBoth = (short) =>
    reduced.some((r) => r.selectors.includes(short) && /animation:\s*none/.test(r.body) && /transition:\s*none/.test(r.body));
  let moving = 0;
  for (const sel of FEATURE) {
    for (const r of ruleBodies(css, sel).filter((x) => x.context.length === 0 || !x.context.includes("@media (prefers-reduced-motion: reduce)"))) {
      const animated = /(?<![-\w])animation\s*:\s*(?!none)/.test(r.body);
      const transitioned = /(?<![-\w])transition\s*:\s*(?!none)/.test(r.body);
      if (!animated && !transitioned) continue;
      moving++;
      const short = sel.replace(/^\.projector > /, "");
      assert.ok(stopsBoth(sel) || stopsBoth(short), `${sel} moves but is not stopped under reduced motion`);
    }
  }
  assert.ok(moving >= 2, "the beam and the lens are the moving parts");
  for (const short of [".beam", ".beam::before", ".lens"]) assert.ok(stopsBoth(short), `${short} entry in the reduced-motion block`);
});

test("inert: the projector markup in index.html is unchanged and has no focusable element added", () => {
  assert.ok(html.includes('<div class="beam" aria-hidden="true"></div>'));
  assert.match(html, /<div class="projector-device" aria-hidden="true">\s*<div class="lens"><\/div>\s*<\/div>/);
  const focusable = html.match(/<(button|a|input|select|textarea)\b|\btabindex\b/g) ?? [];
  assert.equal(focusable.length, 18, "14 before, plus the three material tabs and Ask LUMINA");
  const at = (id) => html.indexOf(`id="${id}"`);
  assert.ok(at("path") > 0 && at("path") < at("scroll") && at("scroll") < at("projector"));
});

test("small screens: no horizontal scroll rule removed, touch target kept, no wide fixed widths in the rig", () => {
  const body = ruleBodies(css, "body").map((r) => r.body).join("\n");
  assert.match(body, /overflow-x:\s*hidden/);
  assert.equal(declValue(css, "--touch-target-min"), "44px");
  for (const r of rules) {
    if (!r.selectors.some((s) => /\.projector-device|\.lens(?![-\w])|\.beam/.test(s))) continue;
    const width = /(?<![-\w])width\s*:\s*([\d.]+)px/.exec(r.body);
    if (width) assert.ok(Number(width[1]) <= 100, `${r.selectors.join(", ")} width ${width[1]}px`);
  }
});
