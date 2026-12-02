import test from "node:test";
import assert from "node:assert/strict";
import {
  stripComments, declValue, ruleBody, ruleBodies, parseRules, urlsIn, rgbaLayers, compositeOver, resolveUrl,
} from "./fixtures/css-parse.mjs";
import { readRepoFile } from "./fixtures/repo.mjs";

test("stripComments removes block comments", () => {
  assert.equal(stripComments("a /* x { y } */ b"), "a  b");
});

test("declValue reads a value up to its top-level semicolon, parentheses aware", () => {
  const css = ":root { --a: 0.84; --g: linear-gradient(0deg, rgba(1, 2, 3, 0.5) 0 1px; , x), url(\"a;b.webp\"); --z: 1 }";
  assert.equal(declValue(css, "--a"), "0.84");
  assert.equal(declValue(css, "--g"), 'linear-gradient(0deg, rgba(1, 2, 3, 0.5) 0 1px; , x), url("a;b.webp")');
  assert.equal(declValue(css, "--z"), "1");
  assert.equal(declValue(css, "--missing"), null);
});

test("declValue ignores comments", () => {
  assert.equal(declValue("/* --veil: 9; */ :root { --veil: 0.5; }", "--veil"), "0.5");
  assert.equal(declValue("/* --veil: 9; */", "--veil"), null);
});

test("ruleBody finds rules by selector text, also inside @media and @supports", () => {
  const css = `
    .a, .b > .c { color: red; }
    @media (max-width: 480px) { .d { width: 1px; } }
    @supports ((-webkit-mask: none) or (mask: none)) { .e::before { mask: none; } }
    @keyframes k { from { opacity: 0 } to { opacity: 1 } }
    .a { color: blue; }`;
  assert.match(ruleBody(css, ".b > .c"), /color: red/);
  assert.match(ruleBody(css, ".a"), /color: red/);
  assert.equal(ruleBodies(css, ".a").length, 2);
  assert.match(ruleBody(css, ".d"), /width: 1px/);
  assert.match(ruleBody(css, ".e::before"), /mask: none/);
  assert.equal(ruleBody(css, "from"), null);
  assert.equal(ruleBody(css, ".zzz"), null);
  const d = parseRules(css).find((r) => r.selectors.includes(".d"));
  assert.deepEqual(d.context, ["@media (max-width: 480px)"]);
});

test("urlsIn returns every url() argument, quoted or not, and skips comments", () => {
  const css = '/* url(no.png) */ a { background: url("../x.webp") , url(y.png), url( \'z.svg\' ); }';
  assert.deepEqual(urlsIn(css), ["../x.webp", "y.png", "z.svg"]);
});

test("rgbaLayers returns every rgba() as [[r,g,b], a]", () => {
  assert.deepEqual(rgbaLayers("a rgba(1, 2, 3, 0.5) b rgba(10,20,30,.25)"), [[[1, 2, 3], 0.5], [[10, 20, 30], 0.25]]);
  assert.deepEqual(rgbaLayers("none"), []);
});

test("compositeOver blends in order and returns #rrggbb", () => {
  assert.equal(compositeOver("#ffffff", [[[7, 11, 10], 0.84]]), "#2f3231");
  assert.equal(compositeOver("#123456", []), "#123456");
  assert.equal(compositeOver("#000000", [[[255, 255, 255], 1]]), "#ffffff");
  assert.equal(compositeOver("#000000", [[[200, 100, 0], 0.5], [[0, 0, 0], 0.5]]), "#321900");
});

test("resolveUrl resolves relative to the stylesheet", () => {
  assert.equal(resolveUrl("styles/library.css", "../assets/art/a.webp"), "assets/art/a.webp");
  assert.equal(resolveUrl("styles/library.css", "x.png?v=1"), "styles/x.png");
});

test("real styles/library.css: finds --night and .sheet, lists urls, ignores comments", () => {
  const css = readRepoFile("styles/library.css");
  assert.equal(declValue(css, "--night"), "#100c08");
  assert.ok(ruleBody(css, ".sheet"), ".sheet rule found");
  const urls = urlsIn(css);
  assert.ok(Array.isArray(urls));
  for (const u of urls) assert.ok(!u.includes("*/"), u);
  // the opening comment of the file mentions system serif stacks; nothing in it may leak out
  assert.equal(declValue(css.slice(0, css.indexOf("*/") + 2), "--night"), null);
});
