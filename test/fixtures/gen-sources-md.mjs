// Generates sources.md-shaped documents with random layer text.

const ALPHABET = "abcdefghijklmnopqrstuvwxyz ABCDEFGHIJ.,;:&()-'\"āēīōūæœéü  ";

export function genText(rng) {
  // Non-empty, no leading or trailing space; internal double spaces and punctuation allowed.
  const core = rng.str(rng.int(3, 40), ALPHABET).trim();
  return core.length ? core : "x";
}

export const LAYER_LINE_PREFIX = {
  latin1541: () => "- Latin (petreius-1541): ",
  newtonLatin: (loc) => `- Latin (newton-keynes-28, ${loc}): `,
  newtonEnglish: (loc) => `- English (newton-keynes-28, ${loc}, normalized): `,
  modern: () => "- Modern rendering (original-2026): ",
};

export const LAYER_ORDER = ["latin1541", "newtonLatin", "newtonEnglish", "modern"];

// Returns { md, passages } where passages[i] holds the generated texts and locators.
export function genSourcesMd(rng, count = rng.int(1, 20)) {
  const passages = [];
  for (let n = 1; n <= count; n++) {
    passages.push({
      number: n,
      texts: Object.fromEntries(LAYER_ORDER.map((k) => [k, genText(rng)])),
      locators: {
        latin1541: "p. 363",
        newtonLatin: `f. ${rng.int(1, 9)}r`,
        newtonEnglish: `f. ${rng.int(1, 9)}r–v`,
        modern: "this project, 2026",
      },
    });
  }
  const head = [
    "# Research sources (generated)",
    "",
    "## Witnesses",
    "- **petreius-1541** — *Tabula*, in *De Alchemia* (Nuremberg: Johannes Petreius, 1541), p. 363. Page image: x.",
    "- **newton-keynes-28** — Isaac Newton, Keynes MS 28.",
    "",
    "## Verified differences between witnesses (Documented facts the app may state)",
    "1. Passage 1: 1541 reads \"a\"; Newton's Latin reads \"b\".",
    "2. Passage 1: both read **c**;",
    "   Newton's English adds d.",
    "",
    "## Interpretations the app may offer (always labelled Interpretation)",
    "- Alchemical reading: one.",
    "- Cosmological reading: two.",
    "- Psychological / contemplative reading: three (a modern reading; label as modern).",
    "",
    "## Passages",
    "",
  ];
  const sections = passages.map((p) => sectionLines(p));
  return { md: [...head, ...sections.flat()].join("\n") + "\n", passages, head, sections };
}

export function sectionLines(p) {
  return [
    `### Passage ${p.number}`,
    ...LAYER_ORDER.map((k) => LAYER_LINE_PREFIX[k](p.locators[k]) + p.texts[k]),
    "",
  ];
}
