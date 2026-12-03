// Text/background color pairs, mirrored from the custom properties in styles/library.css.
// test/projector-colors.test.mjs checks that each value matches the stylesheet and that
// every pair reaches WCAG AA (4.5:1). Change both files together.

export const COLORS = Object.freeze({
  night: "#100c08",
  panel: "#1a1410",
  text: "#f3ead4",
  muted: "#d4c4a0",
  gold: "#c9a24a",
  goldInk: "#6f4a0e",
  holoBg: "#f4ecd9",
  holoText: "#2f2113",
  holoLabel: "#5a4120",
  parchment: "#efe0bb",
  parchmentEdge: "#ead9b0",
  parchmentLit: "#f4e6c0",
  ink: "#2a1c0d",
  inkSoft: "#53391b",
  rubric: "#862711",
});

// [foreground, background, where it is used]
export const TEXT_PAIRS = Object.freeze([
  ["text", "night", "page body text"],
  ["muted", "night", "captions and secondary text"],
  ["text", "panel", "panel body text"],
  ["muted", "panel", "panel secondary text"],
  ["gold", "panel", "panel headings and links"],
  ["holoText", "holoBg", "hologram text"],
  ["holoLabel", "holoBg", "hologram labels"],
  ["goldInk", "holoBg", "hologram headings"],
  ["ink", "parchment", "scroll text"],
  ["ink", "parchmentEdge", "scroll text near the edges"],
  ["inkSoft", "parchmentEdge", "scroll labels near the edges"],
  ["rubric", "parchmentEdge", "scroll numerals and headings"],
  ["ink", "parchmentLit", "selected passage text"],
  ["inkSoft", "parchmentLit", "selected passage labels"],
  ["rubric", "parchmentLit", "selected passage numeral"],
]);

function channel(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`not a #rrggbb color: ${hex}`);
  const n = parseInt(m[1], 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(fg, bg) {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
