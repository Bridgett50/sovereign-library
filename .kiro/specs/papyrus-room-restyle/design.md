# Design Document

## Overview

This feature restyles "The Sovereign Library: First Working Shelf" toward the **Papyrus Reading Room** (a warm
limestone chamber, a real-looking papyrus scroll, a brass magic-lantern projector) blended with the **Lantern of
Alexandria** idea (the lantern projects the selected passage and its beam reacts to the selection). The page stays a
Kiroween piece: "scare me, then make it easy". The room is seen at night by lantern light, so the dark candlelit mood,
the candles, the motes, the moon window and the LUMINA ghost orb all stay.

The change is almost entirely CSS and data. It uses three decorative images the owner generated with ChatGPT and
already placed in `assets/art/`: `bg-chamber.webp` (blurred limestone room), `brass-projector.webp` (transparent
cut-out, lens on its left, 385x350) and `lantern-beam.webp` (faint transparent haze, broad end top-left, narrow tip
bottom-right). They are decorative only: never evidence, never a manuscript, never text. The design:

1. paints `bg-chamber.webp` fixed behind `.night`, under a dark veil of 0.84 (inside the owner's 0.78 to 0.88 range);
2. replaces the CSS-drawn brass housing with the `brass-projector.webp` sprite, aims it into the holographic stage, and
   lets a lantern beam fan from its lens and brighten as the reader selects and reveals a passage;
3. gives the scroll sheet a papyrus grain, strip seams and a rougher edge, with a measured contrast budget;
4. credits the art through the existing rights machinery (allow-list, steering table, `images[]`, validator, write
   guard, Credits dialog) without weakening any rule;
5. proves it with zero-dependency `node --test` checks: art budget, CSS references, allow-list parity, contrast, no
   new visible text.

Nothing in `index.html` changes. The first screen keeps its single primary action ("Begin with passage 1"). No
control is added, moved or reordered.

### Requirement map

The owner's brief is numbered R1 to R9. The requirements document that follows this design keeps the same numbers.

| R | Subject | Where this design handles it |
|---|---|---|
| R1 | Page background, veil, no horizontal scroll, reduced motion | Page background and veil; Reduced motion |
| R2 | Projector sprite, beam, selection reaction, decorative only | Projector rig; Beam and selection levels |
| R3 | Papyrus sheet without losing ink contrast | Papyrus sheet |
| R4 | One clear path | Architecture, "What does not change" |
| R5 | Mobile 375 px | Projector rig, Small screens |
| R6 | No text from the mockups, no new visible text | No-new-text guard |
| R7 | Rights, allow-list, credits, validator, guard | Rights and data decision; Credits panel |
| R8 | 400 KB budget, CSS references | Art budget and reference tests |
| R9 | Every test and the validator stay green | Test impact |

## Decisions and assumptions

The owner asked for no questions. Every choice below is stated so it can be reviewed and reversed.

| # | Decision | Reason and alternatives rejected |
|---|---|---|
| D1 | Language: JavaScript (ES modules) for code and tests, plain CSS for styling. | `.kiro/steering/tech.md` fixes the stack. No framework, no build step, no CDN. |
| D2 | **Art is registered as three `images[]` entries** in `data/tablet.json` with a new role `decorative-art` and a new allow-list source `concept-art-chatgpt-2026`. The entries come from the hand-authored `IMAGES` constant in `scripts/build-data.mjs`, and `research/sources.md` gains a short "Decorative art (not a witness)" section so the facts the app states are still written there first. | The assets rule `assets.unmapped-file` and the write guard rule `hook.asset-unmapped` both require one `images[]` entry per file under `assets/`. Mapping the files is the least invasive way to satisfy them. Rejected: (a) exempting `assets/art/` from the unmapped rule, which weakens a rights rule; (b) a separate `decorativeArt` array, which needs new keys in the schema, the key walker, the asset check and the guard, which is more code in the most security-sensitive scripts; (c) moving the art outside `assets/`, which breaks the owner's paths. |
| D3 | The parser in `build-data.mjs` is **not** changed. `IMAGES` is already a hand-authored constant, as for Petreius and Khunrath. | `parseSourcesDoc` reads passages only. A new `## Decorative art` heading is skipped by it, because any `#`, `##` or `###` heading resets the current passage. |
| D4 | The id `concept-art-chatgpt-2026` is **optional** in the allow-list validator: allowed, never required. The four existing ids stay required. | The existing fixtures, the oracle in `test/allow-list-schema.test.mjs` and `genAllowList` all assume exactly four sources. Requiring a fifth would change shared fixtures and ripple through about ten property tests. A real-repo test (task 4) asserts that the fifth row is present in this repository, so optional in the validator does not mean missing in the product. `unknown-id` still rejects every other id. |
| D5 | The Credits dialog shows **one group**, not three figures: the exact credit line and a one-line note. | Three thumbnails with three identical long captions would add about 120 words of visible text. The owner asked for one credit line and one note. Each `images[]` entry still carries its own `credit` and `rightsStatus` (validator-enforced), and the rights text is shown once in the existing "Text and image sources" list because the new source row is data-driven. Alternative (three figures) is recorded and rejected. |
| D6 | The provenance panel's deep-study "Full source citations" list **skips** the concept-art source. | That list belongs to passage text. Concept art backs no passage, note or layer, and showing it there would look like a witness. The Credits dialog is its home. |
| D7 | Sprite is **not mirrored and not rotated**. It sits at the top right of the projector panel, lens facing left. The beam is angled down and left from the lens over the stage. | The sprite faces left already. Mirroring would aim it away from the stage column and flip its wood plank and lens. Rotating would tilt the plank, which reads as a shelf. The lens in the art is 16 px from the left edge (see Projector rig), so a top-right placement puts the lens over the stage. |
| D8 | The sprite and the beam haze are drawn as **CSS backgrounds and a CSS mask**, not as `<img>`. | Meets "referenced from CSS" (R8), needs no `alt`, causes no layout shift because the box has an `aspect-ratio`, and leaves `index.html` untouched. The container is already `aria-hidden="true"`. CSP `img-src 'self'` covers `url()` in backgrounds and masks. |
| D9 | The beam haze uses `lantern-beam.webp` as a **mask** over an emerald and gold gradient. | The file is pale blue-white. A mask takes only its alpha, so the colour follows the library palette. Browsers that cannot mask still show the existing striped triangle beam. |
| D10 | One palette constant changes: `--parchment-edge` `#dcc38f` becomes `#e2cb9b` in both `styles/library.css` and `src/projector/colors.mjs`. | The papyrus grain darkens the sheet on average. Lifting the edge tone keeps the net look and raises every flat pair: `ink` on edge 9.64 to 10.43, `inkSoft` 6.22 to 6.73, `rubric` 5.30 to 5.73. Without it, the worst-case grain stack would take `rubric` on the edge to 4.43 (below AA). `test/projector-colors.test.mjs` stays green unchanged. |
| D11 | The page veil is **0.84** and flat. The three radial glows on `body` are removed. A dark-only vignette is added on `.night`. | The veil value is inside the owner's range. A flat veil makes the contrast check exact. Glows would lighten the background and need their own budget. The moon window, the candle halos and the motes already carry the light. `.shelves` opacity drops from 0.55 to 0.30 so the limestone shows. |
| D12 | "Contrast stays as today" is made precise: every text pair stays at or above WCAG AA (4.5:1), and body text on the veiled page stays at or above 6.5:1 with the brightest possible pixel under it. | The flat night page gives `muted` 11.52:1 today. The art's brightest pixel (measured: RGB 242,243,240, luminance 0.893) under a 0.84 veil still gives `muted` 7.76:1 (7.54:1 for a pure white pixel), so literal equality is impossible but AA with margin is guaranteed. Most text sits on opaque panels and is unaffected. |
| D13 | Under 340 px wide the sprite is hidden and the beam apex returns to the top centre. At 480 px and below the sprite is 6.5rem wide. Above 480 px it is 8.5rem. | The owner allowed a maximum of about 7.5rem on mobile. 6.5rem leaves 321 px of content width at 375 px for the controls. |
| D14 | The footer sentence "Every text and image here is public domain or written for this project." is **not edited**. | The owner allows no new visible text beyond the credit line and its note. The concept art was made for this project. The sentence is left as is, and the Credits dialog states the real rights. |
| D15 | The steering file `rights-allowlist.md` gets one prose note under the table, and README gets one row. | The table needs the new row for parity. The note says concept art is owner-created, decorative, and cannot back text. The parity parser reads only lines that start with a pipe, so prose is safe. |
| D16 | AI-text rule: the steering rule "any text from AI ... is not allowed" stays in force. The owner explicitly adds AI-generated **images** for decoration only. | The three files were inspected: they contain no lettering, no glyphs and no readable marks. The no-new-text guard keeps it that way for the page. |

## Architecture

```mermaid
graph TD
    CSS1[styles/library.css<br/>veil, sprite, beam, papyrus] -->|url| ART[(assets/art/*.webp<br/>3 decorative files)]
    SRC[research/sources.md<br/>Decorative art section] -.documents.-> BUILD[scripts/build-data.mjs<br/>IMAGES constant]
    BUILD -->|generates| TAB[data/tablet.json<br/>images 3-5: role decorative-art]
    ALLOW[data/rights-allowlist.json<br/>concept-art-chatgpt-2026] --- STEER[.kiro/steering/rights-allowlist.md<br/>table row]
    TAB --> VAL[scripts/validate.mjs<br/>checks: assets, schema, source rules]
    ALLOW --> VAL
    TAB --> GUARD[scripts/hooks/guard-write.mjs<br/>assets/* needs images entry + allow-listed source]
    ALLOW --> GUARD
    TAB --> CRED[src/credits<br/>model + panel]
    ALLOW --> CRED
    CRED --> DLG[Credits dialog:<br/>credit line + note + sources list]
    BODY[body data-selection / data-view<br/>set by render.mjs, unchanged] --> CSS1
```

**What does not change.** `index.html` (CSP meta tag, markup, text, order), `src/main.mjs`, `src/projector/*`,
the LUMINA modules, the hash controller and the citation block. `render.mjs` already writes
`body[data-selection]` (`none` or `chosen`) and `body[data-view]` (`none`, `hologram`, `examine`, `compare`); the beam
reacts to those with CSS only. "Begin with passage 1" stays the one primary action, in the same place.

**What changes.**

| File | Change |
|---|---|
| `styles/library.css` | veil and background, `.night` vignette, `.shelves` opacity, sheet papyrus layers, projector sprite, lens glow, beam and haze, small-screen rules, reduced-motion list |
| `styles/provenance.css` | `.credit-concept-art` block for the Credits dialog |
| `src/projector/colors.mjs` | `parchmentEdge` becomes `#e2cb9b` (with the CSS variable) |
| `src/credits/credits-panel.mjs` | group records with role `decorative-art` into one credit block |
| `src/provenance/provenance-panel.mjs` | `renderCitations` skips the concept-art source |
| `src/shared/sources.mjs` | exports `DECORATIVE_SOURCE_IDS` and `DECORATIVE_ROLE` |
| `scripts/checks/allow-list.mjs` | optional fifth id `concept-art-chatgpt-2026` |
| `scripts/checks/tablet-schema.mjs` | `IMAGE_ROLES` gains `decorative-art` |
| `scripts/checks/source-rules.mjs` | two new rules: role coupling and not-text |
| `scripts/build-data.mjs` | three `IMAGES` entries and two exported constants |
| `research/sources.md` | "Decorative art (not a witness)" section |
| `data/rights-allowlist.json`, `.kiro/steering/rights-allowlist.md` | the new row, cell for cell identical |
| `data/tablet.json` | regenerated by `node scripts/build-data.mjs` only |
| `README.md`, `docs/accessibility-audit.md` | credit row and audit note |

## Sequence Diagrams

### Reader selects and reveals a passage

```mermaid
sequenceDiagram
    participant R as Reader
    participant P as Projector state (existing)
    participant U as render.mjs (existing)
    participant B as body attributes
    participant C as CSS
    R->>P: select(n)
    P->>U: state change
    U->>B: data-selection="chosen"
    B->>C: beam opacity 0.35 to 0.60, lens glow up
    R->>P: reveal()
    P->>U: state change (view = hologram)
    U->>B: data-view="hologram"
    B->>C: beam opacity 0.90, haze visible, lens glow full
    Note over C: reduced motion: same end states, no transition, no pulse
```

### Credits dialog is built

```mermaid
sequenceDiagram
    participant M as main.mjs (existing)
    participant CP as createCreditsPanel
    participant CM as getCredits
    participant G as groupDecorativeCredits
    M->>CP: (tabletData, allowList)
    CP->>CM: records for all images
    CM-->>CP: 5 records (2 source, 3 decorative)
    CP->>G: split by role
    G-->>CP: figures for 2, one block for the 3
    CP-->>M: dialog element (credit line + note, then figures, then sources list)
```

## Components and Interfaces

### Page background and veil (R1)

```css
:root {
  --veil: 0.84;                         /* owner range 0.78 to 0.88; tested */
}
body {
  background-color: var(--night);       /* fallback if the image fails */
  background-image:
    linear-gradient(rgba(7, 11, 10, var(--veil)), rgba(7, 11, 10, var(--veil))),
    url("../assets/art/bg-chamber.webp");
  background-size: auto, cover;
  background-position: 0 0, center 30%;
  background-repeat: no-repeat;
  background-attachment: fixed;         /* already used today; iOS scrolls it, which is harmless on a blurred image */
}
.night::after {                         /* dark-only vignette: can only raise contrast */
  content: "";
  position: absolute; inset: 0;
  background: radial-gradient(ellipse 70% 60% at 50% 40%, transparent 55%, rgba(3, 5, 4, 0.55));
}
.shelves { opacity: 0.30; }             /* was 0.55 */
```

`.night` keeps `z-index: -1`, so candles, halos, motes and the moon window draw over the image. The background
layer is the body's own, so it is behind `.night` by construction. `overflow-x: hidden` on `body` stays. The art is
7.9 KB, so there is no first-load cost to speak of. If the file fails, `background-color` leaves today's night page.

### Projector rig: sprite, lens, beam (R2, R5)

Measured from the file (385x350 px, alpha bounding box 0,23 to 379,327): the bluish lens glow is centred at
**(16.1, 153.7)**, which is **4.2 % of the width and 43.9 % of the height**. The wood plank at the bottom is part of
the sprite and reads as a table top.

```css
:root {
  --projector-pad-x: clamp(0.75rem, 2vw, 1.25rem);   /* also used by .projector padding */
  --sprite-w: 8.5rem;
  --lens-x: calc(100% - var(--projector-pad-x) - var(--sprite-w) * 0.958);  /* from panel left */
  --lens-y: calc(var(--sprite-w) * 0.399);                                  /* 0.439 * 350/385 */
}
@media (max-width: 480px) { :root { --sprite-w: 6.5rem; } }   /* owner limit: about 7.5rem */
@media (max-width: 340px) {
  :root { --lens-x: 50%; --lens-y: 0.5rem; }
  .projector-device { display: none; }
}

.projector-device {                                    /* replaces the housing drawn by ::before */
  position: relative;
  width: var(--sprite-w);
  height: auto;
  aspect-ratio: 385 / 350;
  margin: 0 0 0.4rem auto;                              /* right-aligned in the panel */
  background: url("../assets/art/brass-projector.webp") center / contain no-repeat;
  pointer-events: none;
}
.projector-device::before { content: none; }            /* the old gold housing is deleted */
.lens {                                                 /* glow only, no ring, no box */
  position: absolute;
  left: 4.2%; top: 43.9%;
  width: 20%; aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: radial-gradient(circle, rgba(143, 240, 196, 0.85), rgba(95, 214, 164, 0.35) 45%, transparent 70%);
  mix-blend-mode: screen;
  opacity: 0.55;
  transition: opacity 0.6s ease;
  animation: lens-glow 3.8s ease-in-out infinite;
}
```

**Placement and mirroring (D7).** Not mirrored, not rotated. The lens faces left and the sprite is at the right end
of the band above the toolbar. On desktop the projector panel is at least 23rem wide, so the lens sits over the
right part of the stage and the beam falls down and to the left across it. On mobile the panel is stacked under the
scroll, and the band is 6.5rem x 5.9rem. The sprite never gets a click: `pointer-events: none`, and `.projector-device`
is already `aria-hidden="true"`.

**Beam and selection levels.** The existing `.beam` element keeps its stripes and gradient and its brightness pulse.
Its box now starts at the lens, and its apex is the lens:

```css
.projector > .beam {
  top: var(--lens-y); left: 0; right: 0; bottom: 0;
  clip-path: polygon(var(--lens-x) 0, 100% 100%, 0 100%);   /* apex at the lens */
  opacity: 0.35;                                            /* idle: nothing chosen */
  transition: opacity 0.6s ease;
}
@supports ((-webkit-mask: none) or (mask: none)) {          /* no mask support: keep the plain triangle beam */
.projector > .beam::before {                                /* lantern-beam.webp as a mask */
  content: "";
  position: absolute;
  top: -25%; height: 125%; left: 0; right: -12.36%;         /* puts the flipped haze tip on the apex */
  transform: scaleY(-1);                                    /* broad end bottom-left over the stage */
  background: linear-gradient(0deg, rgba(227, 196, 107, 0.55), rgba(95, 214, 164, 0.5) 60%, transparent);
  -webkit-mask: url("../assets/art/lantern-beam.webp") 0 0 / 100% 100% no-repeat;
          mask: url("../assets/art/lantern-beam.webp") 0 0 / 100% 100% no-repeat;
}
}
body[data-selection="chosen"] .beam { opacity: 0.60; }      /* a passage is selected */
body:not([data-view="none"]) .beam  { opacity: 0.90; }      /* revealed, examined or compared (existing rule, retuned) */
body[data-selection="chosen"] .lens { opacity: 0.85; }
body:not([data-view="none"]) .lens  { opacity: 1; }
```

The factors come from the file: the haze tip is at 89 % of the width and 80 % of the height of the 900x539 image
(alpha bounding box 0,0 to 887,539). After the vertical flip the tip is at 89 % and 20 %. Widening the pseudo-element by
`1/0.89 - 1 = 12.36 %` and raising it by `0.2 x 125 % = 25 %` of the beam height puts the tip on the apex. These are
starting values; the visual check (task 14) confirms the tip lands within 0.75rem of the lens at 375 px and 1280 px.

`.projector > * { position: relative; z-index: 1 }` stays. The `.beam` rule that sets `position: absolute; z-index: 0`
is more specific and stays above it, so the beam is still under the controls. No new element, no new JavaScript.

### Papyrus sheet (R3)

All new texture lives in one custom property, so a test can find every alpha and bound it:

```css
:root {
  --parchment-edge: #e2cb9b;                             /* was #dcc38f (D10) */
  --papyrus-grain:
    /* horizontal fibres: two coprime periods so the pattern does not repeat visibly */
    repeating-linear-gradient(0deg, rgba(110, 75, 30, 0.015) 0 1px, transparent 1px 4px),
    repeating-linear-gradient(0deg, rgba(110, 75, 30, 0.015) 0 1px, transparent 1px 7px),
    /* vertical fibres of the crossed layer */
    repeating-linear-gradient(90deg, rgba(100, 70, 28, 0.015) 0 1px, transparent 1px 5px),
    repeating-linear-gradient(90deg, rgba(100, 70, 28, 0.015) 0 1px, transparent 1px 11px),
    /* strip seams: where papyrus strips overlap, about every 9.2rem */
    repeating-linear-gradient(0deg, transparent 0 9.2rem, rgba(90, 60, 25, 0.05) 9.2rem calc(9.2rem + 2px));
}
.sheet {
  background-image: var(--papyrus-grain), /* existing stains and edge gradient, in their current order */ ...;
}
```

The five layers sum to alpha 0.11 at most, which is the **grain budget**. Worst case (all layers over each other at
full coverage, edge tone) gives about `ink` 9.0, `inkSoft` 5.8, `rubric` 5.0 on the edge (computed for a three-colour
stack of the same total alpha) and higher on `parchment` and `parchmentLit`. The test computes the exact values from
the CSS it parses. It asks for `ink >= 7`, `inkSoft >= 4.8`, `rubric >= 4.8` after the stack, so existing stains keep
a margin.

**Torn-edge feel.** The existing deckle mask has four rows of bites per side (periods 11, 17, 13, 19 px). A fifth and
sixth row with periods 23 and 29 px (mutually coprime with the others) make the edge irregular. A `--papyrus-rim`
inset `0 0 0 2px rgba(120, 80, 30, 0.18)` shadow darkens only the outer two pixels, where no text sits (the sheet's inner
padding is at least 1rem), so it is outside the contrast budget by construction. Text colours (`--ink`, `--ink-soft`,
`--rubric`) and `--parchment` do not change. The selected-passage row keeps its opaque `--parchment-lit`, so it stays the
brightest and clearest part of the sheet.

### Credits panel (R7)

```js
// src/shared/sources.mjs (new exports)
export const DECORATIVE_ROLE = "decorative-art";
export const DECORATIVE_SOURCE_IDS = Object.freeze(["concept-art-chatgpt-2026"]);

// src/credits/credits-panel.mjs
/**
 * @param {Array<{role:string, credit:string, extraCaption:string|null}>} records
 * @returns {Array<{credit:string, note:string|null}>}  unique (credit, note) pairs in first-seen order
 */
export function groupDecorativeCredits(records) { /* ... */ }
```

`createCreditsPanel` partitions `getCredits()` by role. Records that are not decorative go through
`renderImageFigure` exactly as today (so every existing test and caption stays byte-identical). Decorative records
become one element built with `el()` and `textContent` only:

```html
<div class="credit-concept-art">
  <p class="concept-art-credit">Concept art generated with ChatGPT for Loving Grace Technologies.</p>
  <p class="concept-art-note">The papyrus-room look is decorative concept art, not a historical image or a manuscript.</p>
</div>
```

Both strings come from the data (`images[].credit` and `images[].extraCaption`), which come from two constants in
`build-data.mjs`: `CONCEPT_ART_CREDIT` and `CONCEPT_ART_NOTE`. No string literal for them exists in `src/` or
`index.html`. If no decorative record exists, nothing is added, so the panel is unchanged for the old data and for the
random fixtures. The block sits after the figures and before the "Text and image sources" list. `creditsSourcesNode`
needs no change: the new source row appears there because `creditsViewModel` already marks every image's source as
used for "image".

### Validator and rights data (R7)

```js
// scripts/checks/allow-list.mjs
export const FIXED_SOURCE_IDS    = ["petreius-1541", "newton-keynes-28", "khunrath-1609", "original-2026"]; // required
export const OPTIONAL_SOURCE_IDS = ["concept-art-chatgpt-2026"];                                            // allowed
// unknown-id fires for ids outside FIXED + OPTIONAL; missing-id fires only for FIXED.

// scripts/checks/tablet-schema.mjs
export const IMAGE_ROLES = ["source-page", "context", "decorative-art"];

// scripts/checks/source-rules.mjs (new rules, same style as khunrath-role / khunrath-not-text)
//   source.concept-art-role      image with sourceId concept-art-chatgpt-2026 must have role "decorative-art",
//                                and an image with role "decorative-art" must cite concept-art-chatgpt-2026
//   source.concept-art-not-text  no layer, plainSense, note or sourceRegion may cite concept-art-chatgpt-2026
```

The write guard needs **no code change**. Its asset branch already says: allow `assets/<file>` only if an `images[]`
entry names the file and its `sourceId` is on the allow-list. With the three entries mapped, a write to
`assets/art/*` is allowed. Without an entry it is denied (`hook.asset-unmapped`), and with the allow-list row removed
it is denied (`hook.asset-source`). Tests prove all three. The guard's tablet branch runs `runAllChecks`, so the two new
source rules apply to any proposed `data/tablet.json` too.

**Order of edits (the guard checks parity).** Writing `data/rights-allowlist.json` is checked against the steering
table. So the steering row is written first, then the JSON row, in that order (task 5).

### Data models

```js
// data/rights-allowlist.json: one new object appended to sources[] (cells identical to the steering table row)
{
  "id": "concept-art-chatgpt-2026",
  "what": "Concept art generated with ChatGPT for Loving Grace Technologies",
  "rights": "Owner-created concept art for this project, used as decorative background and projector imagery only; not historical evidence and not a manuscript",
  "whereVerified": "owner's ChatGPT library, Dec 2026"
}

// scripts/build-data.mjs
export const CONCEPT_ART_CREDIT = "Concept art generated with ChatGPT for Loving Grace Technologies.";
export const CONCEPT_ART_NOTE   = "The papyrus-room look is decorative concept art, not a historical image or a manuscript.";
// three images[] entries appended after the two existing ones, in this order:
//   { id: "concept-bg-chamber",       file: "assets/art/bg-chamber.webp",       title: "Limestone reading room background (decorative concept art)" }
//   { id: "concept-brass-projector",  file: "assets/art/brass-projector.webp",  title: "Brass magic-lantern projector (decorative concept art)" }
//   { id: "concept-lantern-beam",     file: "assets/art/lantern-beam.webp",     title: "Lantern beam haze (decorative concept art)" }
// each also has: sourceId "concept-art-chatgpt-2026", role "decorative-art",
//   credit CONCEPT_ART_CREDIT, extraCaption CONCEPT_ART_NOTE,
//   rightsStatus "Owner-created concept art, decorative only; not historical evidence and not a manuscript"
```

`research/sources.md` gets this section after "Witnesses" (the build ignores it):

```markdown
## Decorative art (not a witness)
- **concept-art-chatgpt-2026** — three owner-supplied concept images made with ChatGPT for Loving Grace Technologies,
  Dec 2026: `assets/art/bg-chamber.webp` (blurred limestone room), `assets/art/brass-projector.webp` (brass
  magic-lantern projector), `assets/art/lantern-beam.webp` (faint light-beam haze). Decorative background and
  projector imagery only. Not historical evidence and not a manuscript. They contain no readable text. Not verified
  against any public source, because they make no historical claim.
```

The `source-verifier` agent verifies passages and witnesses; this section makes no verifiable historical claim and says
so.

### No-new-text guard (R6)

`visibleTextNodes(html)` is a small helper inside the test. It removes comments, `script` and `style` elements and all
tags, then returns the trimmed, non-empty text pieces in document order.

Three layers of guard:

1. **Static page.** The list returned for `index.html` must equal a frozen list (task 1 captures it from the current
   file before anything changes). Editing page copy later means updating that list on purpose.
2. **Stylesheets.** Every `content:` value in `styles/*.css` must be `""`, `none` or one of the two existing glyph
   strings (`"✦ "`). The restyle adds only `content: ""`.
3. **Credits dialog.** Building the panel from the real data and from the same data without the three art images and
   without the art source row must differ by exactly two text strings, the credit line and the note. The sources list
   differs by exactly one `li`, whose text is built from the allow-list row.

The art itself has no readable text. The three files were opened and inspected during design: a blurred beige room with
an arched window, a brass lantern with no lettering, and a pale haze. The task 14 visual check repeats this look at full
size and records it.

## Algorithmic Pseudocode

All code is JavaScript. Helpers marked "(test)" live in test files only.

### groupDecorativeCredits

```js
export function groupDecorativeCredits(records) {
  const seen = new Set();
  const out = [];
  for (const r of records) {
    if (r.role !== DECORATIVE_ROLE) continue;
    const key = r.credit + "\u0000" + (r.extraCaption ?? "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ credit: r.credit, note: r.extraCaption });
  }
  return out;
}
```

**Preconditions:** `records` is an array of objects as returned by `getCredits`.

**Postconditions:** Returns pairs only from records whose role is `decorative-art`. No two pairs have the same
credit and note. Order is first-seen. Input is not mutated. For the real data the result has length 1.

**Loop invariants:** `seen` holds exactly the keys of the pairs already in `out`.

### Validator rules (source-rules.mjs)

```js
const CONCEPT = "concept-art-chatgpt-2026";
const DECORATIVE = "decorative-art";

for (const [i, img] of tablet.images.entries()) {
  if (!isObject(img)) continue;
  const where = describeImage(img, i);
  const cites = img.sourceId === CONCEPT;
  const deco  = img.role === DECORATIVE;
  if (cites !== deco) {
    add("concept-art-role", where,
        cites ? 'an image citing concept-art-chatgpt-2026 must have role "decorative-art"'
              : 'an image with role "decorative-art" must cite concept-art-chatgpt-2026');
  }
}
for (const p of tablet.passages) {
  for (const layer of Object.values(p.layers ?? {})) if (layer?.sourceId === CONCEPT) add("concept-art-not-text", ...);
  if (p.plainSense?.sourceId === CONCEPT) add("concept-art-not-text", ...);
  if (p.sourceRegion?.sourceId === CONCEPT) add("concept-art-not-text", ...);
  for (const n of p.notes ?? []) if (n?.sourceIds?.includes(CONCEPT)) add("concept-art-not-text", ...);
}
```

**Preconditions:** `tablet.passages` and `tablet.images` are arrays (the schema check guards the rest).

**Postconditions:** For every image, a violation is reported if and only if exactly one of "cites concept art" and
"has role decorative-art" holds. For every passage, a violation is reported for each place that cites concept art as a
source of text.

**Loop invariants:** Each violation names one location and is reported once.

### Contrast helpers (test)

```js
// Composite an array of [[r,g,b], alpha] layers over a hex base, in order, assuming full coverage (worst case).
function compositeOver(baseHex, layers) { /* sRGB linear blend per channel, returns "#rrggbb" */ }

// Parse every rgba(r, g, b, a) between the first top-level "--papyrus-grain:" and its terminating ";".
function papyrusLayers(css) { /* returns [[[r,g,b], a], ...] */ }

// Veil check: base = white (the brightest an image pixel can be), veil colour = night.
function worstPageBackground(veil) {
  return compositeOver("#ffffff", [[[7, 11, 10], veil]]);
}
```

**Preconditions:** the CSS contains one `--papyrus-grain:` declaration and one `--veil:` declaration.

**Postconditions:** `compositeOver` returns a valid `#rrggbb` that is never lighter than `baseHex` for dark layers.
`worstPageBackground` is the lightest background any pixel of the art can produce, so a ratio that passes against it
passes against every pixel. The check does not decode the WebP (no dependency), and does not need to.

### Art file helpers (test)

```js
function isWebp(buf)  { return buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP"; }
function webpSize(buf) { /* VP8X: 24-bit LE at 24 and 27, plus one; VP8L and VP8 variants handled the same way */ }
```

**Postconditions:** `webpSize` returns `{width, height}` or `null` for an unknown chunk. The test uses it to keep the
CSS `aspect-ratio: 385 / 350` equal to the real sprite shape.

## Example Usage

```js
// Real data after the change
const credits = getCredits(tablet, allow);                 // 5 records
credits.filter((r) => r.role === "decorative-art").length; // 3
groupDecorativeCredits(credits);                           // [{ credit: "Concept art ... Technologies.", note: "The papyrus-room look ..." }]

// Validator
runAllChecks(createFsSource(REPO));                        // []

// Guard
decide(JSON.stringify({ tool_input: { path: "assets/art/bg-chamber.webp", text: "" } }), REPO).exitCode; // 0
```

```css
/* How the beam reacts, in one place */
.beam { opacity: 0.35 }                                  /* idle */
body[data-selection="chosen"] .beam { opacity: 0.60 }    /* selected */
body:not([data-view="none"]) .beam  { opacity: 0.90 }    /* revealed, examined, compared */
```

## Data Models

The only new persistent shapes are the three `images[]` entries and the allow-list row shown above, plus one new
role value, `decorative-art`. The `images[]` entry shape is unchanged (`id`, `file`, `title`, `sourceId`, `credit`,
`rightsStatus`, `role`, optional `extraCaption`).

**Validation rules**

- Every file under `assets/` is named by exactly one `images[].file` (existing `assets.unmapped-file`,
  `assets.duplicate-file`). The three art files satisfy it.
- Each decorative image cites `concept-art-chatgpt-2026` and has role `decorative-art`, and no other image does.
- The three decorative entries have identical `credit`, `rightsStatus` and `extraCaption` (checked in the real-data
  test, not by the validator).
- Concept art backs no passage text, plain sense, note or source region.

## Error Handling

### Art file fails to load

**Condition:** `bg-chamber.webp` returns an error (offline, wrong MIME, deleted).
**Response:** `background-color: var(--night)` shows the plain night page, as today. The sprite and haze simply do not
paint. The existing `OFFLINE_ASSET` ghost message is about `<img>` figures and is not triggered by CSS images.
**Recovery:** Reload. Nothing in the app depends on the art, so no feature is lost.

### Mask not supported

**Condition:** A browser ignores `mask` and `-webkit-mask`.
**Response:** The haze pseudo-element would paint as a flat gradient. To avoid that, its rule is wrapped in
`@supports ((-webkit-mask: none) or (mask: none))`. Without support the existing striped triangle beam remains.
**Recovery:** None needed.

### Validator or guard rejects the art

**Condition:** A rights rule fires for `assets/art/*` (`assets.unmapped-file`, `hook.asset-unmapped`,
`hook.asset-source`, `allowlist.unknown-id`).
**Response:** LUMINA's "I'm a ghost, not a pirate" error and the rule name, exactly as for any other file.
**Recovery:** Map the file, or add the source in the documented order (steering row, JSON row, `IMAGES`, rebuild).

### Parity drift

**Condition:** The steering table and the allow-list JSON differ in any cell of the new row.
**Response:** `allowlist.parity-cell` names the id and the field. The existing parity test and the new exact-cell
test both fail.

## Testing Strategy

Baseline first: `node --test` currently runs 318 tests with 1 failure, "the real repository passes with exit 0" in
`test/validator-unit.test.mjs`, because the three art files are unmapped (`node scripts/validate.mjs` exits 2). That
failure is the starting point and turns green when the art is mapped. All tests use `node:test`, zero dependencies, and
plain loops over enumerated inputs. No browser library is added. Browser behaviour (layout, mask, 375 px, reduced
motion, the look) is covered by static CSS checks plus a recorded manual check in task 14.

### New test files

| File | Covers |
|---|---|
| `test/restyle-no-new-text.test.mjs` | R6: frozen `index.html` text, CSS `content:` values, Credits dialog diff, CSP unchanged |
| `test/validator-concept-art.test.mjs` | R7: optional id, `decorative-art` role, the two new source rules, `unknown-id` still firing |
| `test/art-rights.test.mjs` | R7: real allow-list row cell for cell, steering parity, three `images[]` entries, `sources.md` section, validator clean, guard allows, guard denies without entry or source |
| `test/credits-concept-art.test.mjs` | R7: grouped credit block, exact strings, no figures for art, deep-study list skips the source, old data unchanged |
| `test/art-budget.test.mjs` | R8: each file under 400 KiB, WebP magic, exactly the three files, CSS references resolve, no dead `url()` into `assets/`, sprite aspect ratio |
| `test/restyle-contrast.test.mjs` | R1, R3: veil range and worst-case page contrast, grain budget, every pair not lower than before |
| `test/restyle-layout.test.mjs` | R1, R2, R4, R5: sprite and beam rules, selection levels, 6.5rem and 340 px rules, reduced-motion list, `index.html` first-screen structure |

### Test impact

The existing suite stays green except for three tests that assert the old counts of sources and images. They change
only for that reason. Every other test was read and is expected to pass untouched; task 15 runs the full suite to
confirm.

| Existing test | Change | Why |
|---|---|---|
| `test/tablet-data.test.mjs` "every source id in the data is on the allow-list (the four steering ids)" | expected sorted ids gain `concept-art-chatgpt-2026`; title says five | it reads the real allow-list, which now has five rows |
| `test/build-data-real.test.mjs` "real build: two images, ..." | expected `[id, role]` list gains the three decorative entries; title says five | the build now emits five images |
| `test/view-models.test.mjs` "creditsViewModel: every referenced source ..." | expected source ids gain the fifth at the end; add `usedFor` `["image"]` for it | `creditsViewModel` marks each image's source as used, in allow-list order |
| `test/validator-unit.test.mjs` "the real repository passes with exit 0" | none | fails at baseline, passes once the art is mapped |
| `test/allow-list-schema.test.mjs`, `test/allow-list-parity.test.mjs`, `test/credits-completeness.test.mjs`, `test/panel-deep-study.test.mjs`, `test/panel-no-markup.test.mjs`, `test/validator-roles.test.mjs`, `test/validator-assets-correspondence.test.mjs`, `test/write-guard-*.test.mjs`, `test/models-unit.test.mjs`, `test/khunrath-rights.test.mjs`, `test/source-wording.test.mjs`, `test/panels-unit.test.mjs`, `test/security-scan.test.mjs`, `test/projector-colors.test.mjs`, `test/projector-page.test.mjs` | none | their generators never emit the fifth id or the new role; the real-data ones read items by index 0 and 1 or by `sourceId` and role, and the new images are appended after them |

Why the optional id (D4) matters here: with a required fifth id, `genAllowList`, `SOURCE_IDS`, the schema oracle and
`write-guard-assets` would all change. With an optional id they do not.

### Property-style tests (enumerative)

Plain `for` loops over closed inputs, in the style of the existing suite. Each maps to a property below.

- Art budget and integrity: all three files, plus an assertion that the directory holds exactly those three.
- CSS reference closure: each art file against both stylesheets, and every `url()` into `assets/`.
- Allow-list row: four fields against the owner's exact strings and against the steering table.
- Role and source coupling: all five real images, plus generated images over (sourceId x role) for the violation rule.
- Veil: every value from 0.78 to 0.88 in steps of 0.01, plus the value in the CSS, against a luminance sweep of 0 to 1
  in steps of 0.05 for the underlying pixel.
- Grain: the parsed layer list, composited worst case over `parchment`, `parchmentEdge` and `parchmentLit`.
- Reduced motion: every selector this feature animates or transitions, against the reduced-motion block.

### Manual verification (task 14)

Headless Chrome against `python3 -m http.server`, at 1280 px and 375 px, with and without
`prefers-reduced-motion: reduce`. Records: no horizontal scroll; sprite size and lens-to-beam alignment; beam levels at
idle, after selecting and after revealing; papyrus close-up readable; Credits dialog; no console errors; the three
images carry no readable text. Not covered by any test: a real screen-reader pass.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. Properties
serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Art budget and integrity

For every file under `assets/art/`, its size is below 400 KiB (409,600 bytes) and it starts with the WebP signature.
The set of files equals the set of `images[].file` values whose role is `decorative-art`, and has exactly three members.

**Validates: Requirements 8.1, 8.2, 8.5**

### Property 2: Art is referenced from CSS, and CSS references nothing missing

For each of the three art files, some `url()` in `styles/library.css` or `styles/provenance.css` resolves, relative
to the stylesheet, to that file. Every `url()` in either stylesheet that points into `assets/` resolves to an existing
file named by an `images[]` entry. No `url()` is external.

**Validates: Requirements 1.1, 2.1, 8.3, 8.4**

### Property 3: Allow-list and steering parity for the new source

`data/rights-allowlist.json` has a source with id `concept-art-chatgpt-2026` whose `what`, `rights` and
`whereVerified` equal the owner's strings exactly, and the steering table row for that id has identical normalized cells.
The allow-list check returns no violation for the real repository.

**Validates: Requirements 7.1, 7.2, 7.3**

### Property 4: Decorative art is never evidence

For every image, `sourceId` is `concept-art-chatgpt-2026` if and only if `role` is `decorative-art`. No layer, plain
sense, note or source region cites `concept-art-chatgpt-2026`. The validator reports a violation for every input that
breaks either statement and for no input that keeps both.

**Validates: Requirements 7.4, 7.5, 7.9**

### Property 5: Rights guard coherence

For every file under `assets/art/`, the write guard allows a write when the entry and the allow-list row exist, denies
it with `hook.asset-unmapped` when the entry is removed, and denies it with `hook.asset-source` when the allow-list
row is removed. No guard or validator rule is relaxed for any other path.

**Validates: Requirements 7.6, 7.7**

### Property 6: Page text contrast survives the art

For every veil value in the CSS and for every underlying pixel luminance from 0 to 1, `text`, `muted`, `gold` and
`emerald` on the veiled background reach at least 4.5:1, and the worst case (a white pixel) reaches at least 6.5:1 for
`text` and `muted` at the shipped veil. The veil value in the CSS is between 0.78 and 0.88.

**Validates: Requirements 1.2, 1.3**

### Property 7: Ink on papyrus keeps its contrast

For every pair in `TEXT_PAIRS`, the ratio after this feature is at least the ratio before it (the earlier values are
frozen in the test), and every ratio is at least 4.5:1. With every grain layer composited at full coverage over
`parchment`, `parchmentEdge` and `parchmentLit`, `ink` reaches 7:1 and `inkSoft` and `rubric` reach 4.8:1. The sum of
grain layer alphas is at most 0.11.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

### Property 8: No new visible text

The visible text of `index.html` equals the frozen list. Every `content:` value in the stylesheets is empty, `none`
or an existing glyph string. The Credits dialog built from the real data differs from the dialog built without the art
only by the credit line and the note. The credit line and the note do not occur as string literals in `src/` or
`index.html`.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 7.8**

### Property 9: Decorative layers are inert and still

The sprite container and the beam are `aria-hidden`, take no pointer events, and contain no text. Every animation
or transition this feature adds to a selector is turned off under `prefers-reduced-motion: reduce`, and the end states
(beam opacity levels, lens glow) are the same with and without motion.

**Validates: Requirements 1.4, 2.5, 2.6, 2.7**

### Property 10: The beam follows the selection

For each of the three states (nothing chosen, a passage chosen, a view revealed), the beam opacity is strictly higher
than in the previous state, and the three rules are keyed to `body[data-selection]` and `body[data-view]` only.

**Validates: Requirements 2.3, 2.4**

### Property 11: Small screens keep the controls

At 480 px and below the sprite width is at most 7.5rem, at 340 px and below it is hidden, and no new rule sets a fixed
width wider than its container or removes `overflow-x: hidden` from `body`. The sprite box keeps the file's aspect
ratio.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

### Property 12: One clear path

The `index.html` structure of the first screen (skip link, header, intro, `#path` block, scroll) is unchanged: same
elements in the same order, and no new focusable element is added. The "Begin with passage 1" label constant is
unchanged.

**Validates: Requirements 4.1, 4.2, 4.3**

## Performance Considerations

Total art is 72.8 KB (7.9 + 14.8 + 50.1). It loads from CSS, so it does not block the first paint of the scroll. The
page works at once without it. The haze is one masked pseudo-element, and the existing 5-second brightness pulse on
`.beam` is kept, so no new animation is added. The sheet gains five repeating gradients; the sheet is repainted while it
unrolls (2.4 s) and then is static. If a device struggles, `prefers-reduced-motion` removes the unroll and pulse.

## Security Considerations

No new network request type: CSS `url()` and `mask` fetch same-origin files, covered by the existing
`img-src 'self'`. The CSP meta tag is unchanged and a test asserts it byte for byte. No inline style, no `innerHTML`
(the credit block uses `el()`), no external font or tracker. The write guard and the validator keep every rule they have;
the only widenings are one optional id and one role name, each with tests that show other ids and roles are still
rejected. Image content is untrusted data: the credit strings reach the DOM only through `textContent`.

## Dependencies

None added. Uses Node's built-in test runner, `node:fs`, `node:path` and `node:assert`. Headless Chrome is already used
for the project's screenshots (see `docs/accessibility-audit.md`) and is only needed for the manual check.
