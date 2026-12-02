# Implementation Plan

## Overview

Restyles the library toward the Papyrus Reading Room and the Lantern of Alexandria with three decorative images, in
TDD order: a baseline and a no-new-text guard first, then failing tests for the rights data, the validator, the
credits and the CSS, then the code and styles that turn them green, then a recorded visual check and the docs.
Vanilla ES modules and CSS, `node --test`, zero dependencies (`tech.md`). `index.html`, passage text, LUMINA, deep
links and citations are not changed.

**Conventions for every task.**

- Names are exactly those in design.md: role `decorative-art`, source id `concept-art-chatgpt-2026`, constants
  `CONCEPT_ART_CREDIT` and `CONCEPT_ART_NOTE` (in `scripts/build-data.mjs`), `DECORATIVE_ROLE` and
  `DECORATIVE_SOURCE_IDS` (in `src/shared/sources.mjs`), `groupDecorativeCredits` (in `src/credits/credits-panel.mjs`),
  the custom properties `--veil`, `--papyrus-grain`, `--sprite-w`, `--lens-x`, `--lens-y`, and the CSS classes
  `.credit-concept-art`, `.concept-art-credit`, `.concept-art-note`.
- Nothing is implemented outside the files each task names. `index.html`, `data/tablet.json` by hand, the assets and
  the Write_Guard code are never edited by hand. `data/tablet.json` changes only by running
  `node scripts/build-data.mjs`.
- Order of rights edits matters because the Write_Guard checks parity: the steering row first, then the Allow_List
  row, then `IMAGES`, then the rebuild (task 6).
- Tests use plain loops over closed inputs on the real files. No browser and no new dependency. All DOM tests use the
  fake DOM in `test/fixtures/fake-dom.mjs`. All new DOM uses `el()` and text content, never `innerHTML`.
- Test helpers for CSS live in `test/fixtures/css-parse.mjs` (task 2). Tests find CSS by custom property and by
  selector text, not by line number.
- No two tasks in one wave write the same file. `styles/library.css` is written by tasks 12, 13 and 14 in separate waves.
- Tasks 3, 5, 7, 9, 10 and 11 are expected to fail when run alone. Do not weaken a test to get green.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "3", "5", "7"] },
    { "id": 2, "tasks": ["4", "9", "10", "11"] },
    { "id": 3, "tasks": ["6"] },
    { "id": 4, "tasks": ["8", "12"] },
    { "id": 5, "tasks": ["13"] },
    { "id": 6, "tasks": ["14"] },
    { "id": 7, "tasks": ["15"] },
    { "id": 8, "tasks": ["16"] }
  ]
}
```

## Tasks

- [x] 1. Record the baseline and write `test/restyle-no-new-text.test.mjs` (static part)
  - Run `node --test` and `node scripts/validate.mjs` first. Expected: 318 tests, 317 pass, 1 fail ("the real repository
    passes with exit 0"); validator exits 2 with three `assets.unmapped-file` lines for `assets/art/*`. Write both
    results in the task result as the starting point (Req 9.1, 9.2).
  - Capture the visible text of the current `index.html` (strip comments, `script`, `style` and tags; trim; keep
    non-empty pieces in document order) and freeze it as an array in the test. The test asserts the helper returns the
    same array (Req 6.1, 4.1). Add a comment: changing page copy later means updating this list on purpose.
  - Assert every `content:` value in `styles/library.css` and `styles/provenance.css` is `""`, `none` or `"✦ "` (Req 6.2).
  - Assert the CSP meta tag equals today's exact string (Req 9.4) and that `index.html` has no `style=` attribute, no
    `<style>` and no `<img` (Req 2.5, 9.4).
  - Assert the Credit_Line and Credit_Note strings (spelled exactly as in design.md) occur in no file under `src/` and
    not in `index.html` (Req 7.8). Assert neither string contains "As above", a Greek letter or a Latin passage phrase
    from `data/tablet.json` layers (Req 6.4).
  - The credits-dialog diff (Req 6.3) is added in task 8 once the data exists.
  - This file must pass now. Run it.
  - _Requirements: 4.1, 6.1, 6.2, 6.4, 7.8, 9.1, 9.2, 9.4_

- [x] 2. Add CSS test helpers `test/fixtures/css-parse.mjs` and `test/css-parse.test.mjs`
  - Helpers, all pure and dependency-free: `stripComments(css)`; `declValue(css, "--veil")` for the value of a custom
    property in `:root` up to its top-level `;` (parenthesis depth aware); `ruleBody(css, selector)` for the body of the
    first rule whose selector list contains the text, including rules inside `@media` and `@supports`;
    `urlsIn(css)` returning every `url()` argument; `rgbaLayers(text)` returning `[[r,g,b], a]` for every `rgba(...)`;
    `compositeOver(baseHex, layers)` returning `#rrggbb` (sRGB channel blend, in order); `resolveUrl(cssFile, url)`
    resolving relative to the stylesheet.
  - `test/css-parse.test.mjs` unit-tests each helper on small literal strings and on the real `styles/library.css`
    (finds `--night`, finds `.sheet`, lists its `url()` calls so far, extracts nothing from comments). Include a known
    value: `compositeOver("#ffffff", [[[7,11,10], 0.84]])` equals `#2f3231`.
  - Passes on its own. Run it.
  - _Requirements: 8.3, 8.4, 9.1_

- [x] 3. Write the failing `test/validator-concept-art.test.mjs`
  - Use `genFileset` and `memorySource` as the other validator tests do. Extend the base allow-list in the test with the
    `concept-art-chatgpt-2026` row; do not change shared fixtures.
  - Optional id (Req 7.3): an allow-list with the four ids has no `allowlist.*` violation; with the fifth row added it
    has none; `hortulanus-1931` and an id such as `concept-art-chatgpt-2027` still give `allowlist.unknown-id`; removing
    one of the four still gives `allowlist.missing-id`.
  - Role (Req 7.5): `IMAGE_ROLES` includes `decorative-art`; an image with the fifth source and role `decorative-art`
    gives no violation; role `banner` still gives `tablet.field-type`.
  - Coupling (Req 7.5): for every pair (sourceId in the five ids) x (role in `context`, `source-page`,
    `decorative-art`), `source.concept-art-role` appears if and only if exactly one of "cites concept art" and "has role
    decorative-art" is true. Existing rules `source.khunrath-role` and `source.petreius-role` still fire for their pairs.
  - Not text (Req 7.9): citing the fifth source from a layer, `plainSense`, `sourceRegion` or a note's `sourceIds` gives
    `source.concept-art-not-text` for each place.
  - No other rule weakened (Req 7.7): a path outside `assets/`, a duplicate file and an unmapped file under `assets/art/`
    still give `assets.path`, `assets.duplicate-file` and `assets.unmapped-file`.
  - Confirm it fails now (the fifth id is `unknown-id`, the role is `field-type`, the rules do not exist).
  - _Requirements: 7.3, 7.5, 7.7, 7.9_

- [x] 4. Extend the validator minimally
  - `scripts/checks/allow-list.mjs`: add `OPTIONAL_SOURCE_IDS = ["concept-art-chatgpt-2026"]`. `unknown-id` fires for ids
    outside the fixed and optional lists, and its message reads "is not one of the allowed ids". `missing-id` still
    covers only `FIXED_SOURCE_IDS`.
  - `scripts/checks/tablet-schema.mjs`: `IMAGE_ROLES = ["source-page", "context", "decorative-art"]`.
  - `scripts/checks/source-rules.mjs`: add the two rules in design.md (`source.concept-art-role`,
    `source.concept-art-not-text`), written like the Khunrath rules, covering layers, `plainSense`, `sourceRegion` and
    note `sourceIds`.
  - Do not touch `guard-write.mjs`. Turns `test/validator-concept-art.test.mjs` green. Run it, then the full suite: only
    the baseline failure and the not-yet-implemented tests may fail.
  - _Requirements: 7.3, 7.5, 7.7, 7.9_

- [x] 5. Write the failing `test/art-rights.test.mjs` and update the three count tests
  - `test/art-rights.test.mjs`, real files (Req 7.1 to 7.7, 7.10): the Allow_List has the new row with the four cells equal
    to the owner's strings; the Steering_Table row has cells identical after `normalizeCell`; the steering file keeps
    the parity test green and contains the prose note (a line that names `concept-art-chatgpt-2026`, "decorative" and "cannot
    back text"); `data/tablet.json` has five images, the last three with `sourceId` `concept-art-chatgpt-2026`, role
    `decorative-art`, `credit` equal to `CONCEPT_ART_CREDIT`, `extraCaption` equal to `CONCEPT_ART_NOTE` (both imported
    from `scripts/build-data.mjs`), identical across the three, with `file` equal to the three Art_Files in that order;
    `research/sources.md` has a "## Decorative art (not a witness)" section naming all three paths; `runAllChecks` on the
    real repository returns `[]`.
  - Guard (Req 7.6): copy the real `data/`, `.kiro/steering/rights-allowlist.md` and the art files into a temp dir (use
    `test/fixtures/tmp.mjs`); `decide(payload("assets/art/bg-chamber.webp", ""), root)` exits 0 for each file; after
    removing its `images[]` entry, exits 2 with `hook.asset-unmapped`; after removing the allow-list row, exits 2 with
    `hook.asset-source`.
  - Update `test/tablet-data.test.mjs` (the "four steering ids" test: expect five sorted ids, retitle), `test/build-data-real.test.mjs`
    ("two images" test: expect the five `[id, role]` pairs, retitle) and `test/view-models.test.mjs` (creditsViewModel
    test: expect the fifth id last and `usedFor` `["image"]`). Change nothing else in them.
  - Confirm the new file and the three updated tests fail now.
  - _Requirements: 7.1, 7.2, 7.4, 7.6, 7.10, 9.3_

- [x] 6. Add the rights data, in order, and rebuild
  - 1. `.kiro/steering/rights-allowlist.md`: add the table row (cells exactly as in design.md, no asterisks, no pipes) and
       one prose note under the table (D15: owner-created, decorative, cannot back text, not a public-domain source).
  - 2. `data/rights-allowlist.json`: append the row (same four strings). Write steering before this step so the Write_Guard
       parity check passes.
  - 3. `research/sources.md`: add the "Decorative art (not a witness)" section after "Witnesses", as written in design.md.
  - 4. `scripts/build-data.mjs`: export `CONCEPT_ART_CREDIT` and `CONCEPT_ART_NOTE`; append the three `IMAGES` entries in
       the order and with the fields in design.md.
  - 5. Run `node scripts/build-data.mjs`, then run it again and confirm `data/tablet.json` does not change (Req 7.10).
  - Run `node scripts/validate.mjs`: exit 0. Run the full suite: `test/art-rights.test.mjs`, the three updated tests,
    `test/validator-concept-art.test.mjs` and "the real repository passes with exit 0" are green; the CSS and credits tests
    from tasks 7, 9, 10 and 11 may still fail.
  - _Requirements: 7.1, 7.2, 7.4, 7.10, 9.2_

- [x] 7. Write the failing `test/credits-concept-art.test.mjs`
  - Use fixture data built in the test (a small tablet with two normal images and three decorative ones, and an allow-list
    with five rows), so the file does not depend on task 6. Use the fake DOM and `findAll`.
  - `groupDecorativeCredits`: returns one pair for three identical records, two pairs when the notes differ, nothing when no
    record is decorative, keeps first-seen order, and does not mutate its input (Req 7.8).
  - `createCreditsPanel`: with the fixture, `figure` elements equal the number of non-decorative images; exactly one
    `.credit-concept-art` holds one `p.concept-art-credit` whose text is exactly the Credit_Line and one `p.concept-art-note`
    whose text is exactly the Credit_Note; the block comes after the last figure; no `<img>` is created for decorative
    records. With a fixture that has no decorative image, the element structure equals today's (compare tag counts with and
    without) (Req 7.8, 6.3).
  - Text safety: poison the decorative `credit` and `extraCaption` with markup strings as `test/panel-no-markup.test.mjs`
    does; no element is added, and `script` count is 0.
  - `renderCitations(allowList)` with the fixture allow-list: the list has four items and none starts with
    `concept-art-chatgpt-2026`; with a four-row allow-list the list is unchanged (Req 7.9).
  - Confirm it fails now (no group, no filter).
  - _Requirements: 6.3, 7.8, 7.9_

- [x] 8. Implement the credit block and the citation filter, and add the real-data diff test
  - `src/shared/sources.mjs`: export `DECORATIVE_ROLE = "decorative-art"` and `DECORATIVE_SOURCE_IDS = Object.freeze(["concept-art-chatgpt-2026"])`.
  - `src/credits/credits-panel.mjs`: export `groupDecorativeCredits`; `createCreditsPanel` renders non-decorative records
    with `renderImageFigure` exactly as before, then one `.credit-concept-art` block with `el()` and `textContent`, only when
    a decorative record exists.
  - `src/provenance/provenance-panel.mjs`: `renderCitations` skips ids in `DECORATIVE_SOURCE_IDS`.
  - `styles/provenance.css`: `.credit-concept-art` block: same padding, border and colors as `.credit-entry`, text from
    `--text` on `--panel`, wraps at 375 px, no transition. No new color constants.
  - Extend `test/restyle-no-new-text.test.mjs` (Req 6.3): build the Credits_Dialog from the real data and from the same data
    without the three art images, and compare the sets of text strings: the difference is exactly the Credit_Line and the
    Credit_Note. Build `creditsSourcesNode(creditsViewModel(...))` both ways: one extra `li`, whose text equals
    `concept-art-chatgpt-2026: ` + the allow-list `what`, `rights` and the "Used for: image" text the existing node builds.
  - Add a `test/security-scan.test.mjs`-style assertion inside `test/credits-concept-art.test.mjs`: the edited source files
    contain no `innerHTML`. Turns task 7 green. Run the full suite.
  - _Requirements: 6.3, 7.8, 7.9_

- [x] 9. Write `test/art-budget.test.mjs`
  - Budget (Req 8.1, 8.2, 8.5): each file in `assets/art/` is under 409,600 bytes and starts with `RIFF` and `WEBP`; the
    directory holds exactly the three expected names; the set equals the `images[].file` values with role `decorative-art`.
  - References (Req 8.3, 8.4, 1.1, 2.1): for each file some `url()` in `styles/library.css` or `styles/provenance.css`
    resolves (use `resolveUrl`) to it; every `url()` that points into `assets/` resolves to an existing file named by an
    `images[]` entry; no `url()` starts with `http`, `//` or `data:`.
  - Shape (Req 5.3): parse `brass-projector.webp` dimensions (VP8X, VP8L or VP8 chunk) and assert they are 385 by 350, and that
    `styles/library.css` contains `aspect-ratio: 385 / 350` in the `.projector-device` rule.
  - The size, signature and set checks pass after task 6; the reference and shape checks fail until tasks 12 and 14.
  - _Requirements: 1.1, 2.1, 5.3, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 10. Write `test/restyle-contrast.test.mjs`
  - Veil (Req 1.2, 1.3): `declValue(css, "--veil")` is a number from 0.78 to 0.88 inclusive and equals 0.84; the `body` rule uses
    `var(--veil)` over `url("../assets/art/bg-chamber.webp")` with `background-attachment: fixed`. For every veil value from 0.78
    to 0.88 in steps of 0.01 and every pixel luminance (gray level) from 0 to 255 in steps of 15, composite the night color
    at the veil alpha over that gray; assert `text`, `muted`, `gold` and `emerald` reach 4.5:1 against it; assert the worst case
    (gray 255) at 0.84 reaches 6.5:1 for `text` and `muted`.
  - Grain (Req 3.1, 3.2): `rgbaLayers` on the `--papyrus-grain` value; the sum of alphas is at most 0.11; with all layers composited
    over `parchment`, `parchmentEdge` and `parchmentLit`, `ink` is at least 7, `inkSoft` and `rubric` at least 4.8.
  - Palette (Req 3.3, 3.4): a frozen table of the 16 `TEXT_PAIRS` ratios as they were before this feature (computed now, from
    `#dcc38f`, and written into the test as numbers); every current ratio is at least its frozen value and at least 4.5. The
    only `COLORS` entry that differs from the pre-feature set is `parchmentEdge`, equal to `#e2cb9b`. `ink`, `inkSoft`, `rubric`,
    `parchment` and `parchmentLit` equal their old values.
  - Edge (Req 3.5): the `.sheet` mask lists at least six bite rows and the periods 23 px and 29 px appear in it; the rim shadow
    is at most 2px wide (`--papyrus-rim`).
  - Fails now (no `--veil`, no `--papyrus-grain`, old palette).
  - _Requirements: 1.2, 1.3, 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 11. Write `test/restyle-layout.test.mjs`
  - Sprite (Req 2.1, 2.2, 5.1, 5.2): the `.projector-device` rule has `background:` with `url("../assets/art/brass-projector.webp")`,
    `aspect-ratio: 385 / 350`, `pointer-events: none`, `width: var(--sprite-w)`, and no `transform`; no rule `.projector-device::before`
    draws a background or gradient. Under `@media (max-width: 480px)` `--sprite-w` is at most 7.5rem; under
    `@media (max-width: 340px)` `.projector-device` is `display: none` and `--lens-x` is `50%`. `.lens` has no `box-shadow` ring.
  - Beam (Req 2.3, 2.4): the `.beam` rule's `clip-path` starts at `var(--lens-x) 0`; the `::before` rule is inside an `@supports` block and
    uses `mask` and `-webkit-mask` with `lantern-beam.webp`; three rules key the opacity to `body[data-selection="chosen"]` and
    `body:not([data-view="none"])` only; opacities are 0.35, 0.60, 0.90 and strictly increasing; the lens opacities are 0.55, 0.85, 1.
  - Reduced motion (Req 1.4, 2.6): collect every selector in this feature that has `animation` or `transition`; each is in the
    `@media (prefers-reduced-motion: reduce)` block with `animation: none` and `transition: none`.
  - Inert (Req 2.5, 2.7, 4.1, 4.2): `index.html` still has `<div class="beam" aria-hidden="true">` and `<div class="projector-device" aria-hidden="true">`
    with only `<div class="lens"></div>` inside; the count of focusable elements in `index.html` (button, a, input, select, textarea,
    `tabindex`) equals a frozen number captured now; the order of the ids `path`, `scroll`, `projector` is unchanged.
  - Small screens (Req 1.5, 5.3, 5.4): `body` still has `overflow-x: hidden`; `--touch-target-min: 44px` is unchanged; no new
    rule sets a `width` in `px` above 100 in the sprite, lens or beam rules.
  - Fails now (no sprite rule, no levels).
  - _Requirements: 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4_

- [x] 12. Style the page background and the veil
  - `styles/library.css`: add `--veil: 0.84` in `:root`; replace the `body` background with the veil over
    `url("../assets/art/bg-chamber.webp")` as in design.md (keep `background-color`, `overflow-x: hidden` and the other body
    rules); remove the three radial glows from `body`; add `.night::after` (dark-only vignette, `content: ""`); set `.shelves`
    opacity to 0.30. Leave candles, halos, motes and the moon window as they are.
  - Run `test/restyle-contrast.test.mjs` (veil part) and `test/art-budget.test.mjs` (the `bg-chamber` reference): both green. Run
    the full suite: nothing that passed before fails.
  - Quick look in headless Chrome at 1280 px and 375 px if available; the thorough check is task 15.
  - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.6, 1.7_

- [x] 13. Style the papyrus sheet and change the one palette constant
  - `src/projector/colors.mjs`: `parchmentEdge` becomes `#e2cb9b`. `styles/library.css`: `--parchment-edge: #e2cb9b` in the same
    edit session. `test/projector-colors.test.mjs` stays unchanged and green.
  - `styles/library.css`: add `--papyrus-grain` (five layers, total alpha 0.11) and `--papyrus-rim` in `:root`, and use them in
    `.sheet` (`background-image: var(--papyrus-grain), <existing stains and edge gradient>`; rim added to `box-shadow`). Add two
    deckle rows (periods 23 px and 29 px) to the `-webkit-mask` and `mask` lists. Leave `--ink`, `--ink-soft`, `--rubric` and
    `--parchment` alone and keep the unroll animation.
  - Turns the grain, palette and edge parts of `test/restyle-contrast.test.mjs` green. Run the full suite.
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 14. Style the projector sprite, lens glow, beam, small screens and reduced motion
  - `styles/library.css`: add `--projector-pad-x`, `--sprite-w`, `--lens-x`, `--lens-y` and the `@media (max-width: 480px)` and
    `@media (max-width: 340px)` rules; use `--projector-pad-x` in the `.projector` padding. Rewrite `.projector-device` as the
    Sprite, delete its `::before` housing, rewrite `.lens` as the glow, and replace the `@keyframes lens` with `lens-glow`
    (opacity and scale only). Rewrite the `.projector > .beam` rule (apex clip-path, three opacity levels) and add the
    `::before` haze inside `@supports`, as in design.md. Add the `.beam`, `.beam::before` and `.lens` entries to the
    reduced-motion block (`animation: none`, `transition: none`).
  - Turns `test/restyle-layout.test.mjs` and the rest of `test/art-budget.test.mjs` green. Run the full suite: 0 failures.
  - _Requirements: 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 5.1, 5.2, 5.3, 8.3_

- [x] 15. Verify in a browser at 375 px and 1280 px, and record it
  - Serve with `python3 -m http.server` (start it in the background, stop it after). Use headless Chrome as in
    `docs/accessibility-audit.md`. Check each of: 1280 px and 375 px; idle, after selecting a passage, after Begin with passage 1,
    after Examine; with and without `prefers-reduced-motion: reduce`.
  - Record yes or no for each: no horizontal scroll; no console error; the lens glow sits on the sprite's lens and the beam apex is
    within 0.75rem of it at both widths (adjust the `--lens-*` factors in design.md if not, and re-run the tests); the beam is
    visibly brighter at each level; the papyrus close-up is readable and shows grain; the Credits dialog shows the credit line and the
    note once and no thumbnails of the art; the first screen still has one primary action; touch targets are 44 px or more; the three
    art images show no readable text (open each at full size).
  - Save screenshots as `docs/screenshots/papyrus-desktop.png`, `papyrus-mobile-375.png`, `papyrus-beam-levels.png` and
    `papyrus-credits.png`, and write the results table, with anything not checked (a real screen-reader pass, a physical phone, Safari
    and Firefox), in `docs/papyrus-room-verification.md`.
  - Fix any CSS problem found in `styles/library.css` and re-run `node --test`.
  - _Requirements: 1.4, 1.5, 2.3, 2.4, 4.2, 5.3, 5.4, 6.4, 9.5_

- [x] 16. Docs and final verification
  - `README.md`: in "Sources and rights" add a row for the concept art (owner-created, decorative only, not public domain, not
    evidence) and change the line "Only allow-listed public-domain sources are used" to say that decorative owner art is also
    allow-listed and credited; in "What you can do" or the layout list add one sentence about the Papyrus Reading Room look. Do
    not edit `index.html`.
  - `docs/accessibility-audit.md`: add a short dated note that the restyle added decorative, `aria-hidden` layers, no new
    controls, and points to `docs/papyrus-room-verification.md`.
  - Run the full `node --test` and `node scripts/validate.mjs`: 0 failures, exit 0, with the task 1 baseline plus the new tests
    (Req 9.1, 9.2). Run `git status` and confirm only these changed or were added: the files named in tasks 1 to 15, `README.md`,
    `docs/` files, `assets/art/*` (now tracked) and this spec. Confirm `index.html` and `src/main.mjs` are unchanged.
  - _Requirements: 4.1, 7.7, 9.1, 9.2, 9.3, 9.4_

## Notes

- No task is optional. Tests are written before the code that satisfies them (3 before 4, 5 before 6, 7 before 8, 9 to 11 before 12
  to 14) and live inside the task that creates them.
- The only existing tests edited are the three in task 5, and only for the new counts. If any other existing test fails after a
  task, fix the code, not the test, unless the failure is a real count of sources or images.
- `node --test` does not cover how the page looks, the mask in real browsers, the 375 px layout or a screen reader. Task 15 covers
  the first three by eye and records that a screen-reader pass was not done.
- Decisions D1 to D16 in design.md are the owner's "no questions" answers. Change one there first, then here.
