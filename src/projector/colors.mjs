// Text/background color pairs, mirrored from the custom properties in styles/library.css.
// test/projector-colors.test.mjs checks that each value matches the stylesheet and that
// every pair reaches WCAG AA (4.5:1). Change both files together.

export const COLORS = Object.freeze({
  night: "#070b0a",
  panel: "#101b17",
  text: "#f1e8d2",
  muted: "#cfc5ab",
  gold: "#e3c46b",
  emerald: "#5fd6a4",
  holoBg: "#03130d",
  holoText: "#dcfbea",
  holoLabel: "#7fe6b8",
  parchment: "#efe0bb",
  parchmentEdge: "#e2cb9b",
  parchmentLit: "#e3ecc9",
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
  ["emerald", "panel", "panel layer labels"],
  ["holoText", "holoBg", "hologram text"],
  ["holoLabel", "holoBg", "hologram labels"],
  ["gold", "holoBg", "hologram headings"],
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
