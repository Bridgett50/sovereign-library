# Implementation Plan

## Overview

Builds the LUMINA engine (`src/lumina/lumina.mjs`) and panel (`src/lumina/lumina-panel.mjs`, wired by
`src/lumina/boot.mjs`) from design.md, in dependency order: Ghost_Error/validation primitives first, then each
Action (Explain, Explore, Compare, Fact_Vs_Speculation), then the shared Statement/label invariant guard, then the
About disclosure, then static purity/security checks, then the panel's render-model and DOM layers, and finally
verification of the accessibility/security requirements that `node --test` cannot check. Every automated step
uses `node --test` with zero dependencies, per `tech.md`.

**Reconciliation (applied during implementation).** `data/tablet.json`, `data/rights-allowlist.json` and
`scripts/build-data.mjs` (provenance-rights) and the scroll-projector UI (`src/main.mjs`, `src/projector/*`,
`src/projector/lumina-bridge.mjs`, mount point `#lumina-mount`) are canonical. So:

- Files live in `src/lumina/` (not `assets/js/`). Tests live in `test/` (not `test/fixtures` samples): the real
  data and the shared generators in `test/fixtures/gen-tablet.mjs` and `repeat.mjs` replace the hand-written
  `tablet.sample.mjs` and `allowlist.sample.mjs` fixtures, so tasks 1 and the "integration test" note are merged.
- Tablet_Data is the real shape (passages array; layers `latin1541`/`newtonLatin`/`newtonEnglish`/`modern`;
  `notes[]` with `kind`; `plainSense`). Label text is `Translation note` (not `Translation_Note`). Mode is
  `"deep"`/`"everyday"`. Engine functions take `options = { mode, assetUnavailable }`.
- The four ghost texts come from `src/shared/ghost-messages.mjs`.
- Two additions requested by the owner: the two featured Truth_Notes (passage 3 "meditatione" vs "mediation";
  passage 2 "As above, so below" is not in the text), requirement 16, and one clear everyday path, requirement 17.
- Property tests use the seeded `repeat()` helper (no PBT library and no PBT status tool in this repo).
- Hortulanus is not in the data, so the engine has nothing to leak (Requirement 7.7).

## Task Dependency Graph

```
1 (scaffold + fixtures)
 ├─> 2 (validation + ghost errors) ─> 2.1
 │     └─> 3 (allow-list check) ─> 3.1
 │           ├─> 4 (opening lines) ─> 4.1
 │           ├─> 5 (mode resolution) ─> 5.1
 │           ├─> 10 (statement/label guard + asset flag) ─> 10.1, 10.2
 │           │     ├─> 6 (explain) ─> 6.1
 │           │     ├─> 7 (explore) ─> 7.1
 │           │     ├─> 8 (compare) ─> 8.1
 │           │     └─> 9 (factVsSpeculation) ─> 9.1
 │           └─> 11 (aboutDisclosure) ─> 11.1, 11.2
 └─> 12 (static source-inspection tests) [independent of 2–11, needs only scaffolded files]

13 (toRenderModel / aboutPanelRenderModel) depends on 6, 7, 8, 9, 10, 11 ─> 13.1
14 (mount DOM application) depends on 13
14.1 (featured truth notes) depends on 6, 9, 13
15 (page wiring + a11y/security verification) depends on 14, 14.1
```

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "12"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["4.1", "5.1", "10.1", "10.2"] },
    { "id": 4, "tasks": ["6.1", "7.1", "8.1", "9.1", "11.1", "11.2"] },
    { "id": 5, "tasks": ["13.1"] },
    { "id": 6, "tasks": ["14", "14.1"] },
    { "id": 7, "tasks": ["15"] }
  ]
}
```

## Tasks

- [x] 1. Scaffold module files and fixtures
  - Created `src/lumina/lumina.mjs` (engine), `src/lumina/lumina-panel.mjs` (panel) and `src/lumina/boot.mjs`
    (page glue). Fixtures are the real `data/tablet.json`, `data/rights-allowlist.json` and the generators in
    `test/fixtures/gen-tablet.mjs`, with unique texts per field for grounding checks.
  - _Requirements: 1.1, 7.1, 7.2, 7.3_

- [x] 2. Implement passage/layer validation and Ghost_Error construction
  - `isPassageNumber`, layer-key validation against `COMPARE_LAYERS`, `GHOST_ERRORS` (exact text from
    `src/shared/ghost-messages.mjs`) and `makeGhostError(type)`, which never sets `openingLine` and never gives
    its single Statement a label.
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 9.3_

- [x] 2.1 Write property test for unknown-passage domain and ghost-error shape
  - `test/lumina-engine.test.mjs`, Property 8.
  - _Requirements: 8.1, 9.3_

- [x] 3. Implement provenance/allow-list checking
  - `isAllowed(sourceIds, allowList)` against `allowList.sources[].id`; every action's `finish()` returns
    `blockedSourceError` if any Statement source id is not allowed.
  - _Requirements: 7.3, 7.4, 8.2_

- [x] 3.1 Write property test for allow-list grounding
  - Property 3 (a randomly removed id blocks every Statement that needs it), plus the blocked-source example.
  - _Requirements: 7.3, 7.4_

- [x] 4. Implement the fixed Opening_Line table and deterministic selection
  - `OPENING_LINES` (frozen) and `pickOpeningLine(action, passageNumber)`; never used on Ghost_Error paths.
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 4.1 Write property test for opening-line determinism and error exclusion
  - Property 9.
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 5. Implement Mode resolution
  - `resolveMode(mode)` returns `"deep"` only for exactly `"deep"` (the mode-store value); everything else is
    `"everyday"`.
  - _Requirements: 10.3_

- [x] 5.1 Write property test for mode default behavior
  - Property 10 (garbage modes equal everyday; deep adds Latin and citations).
  - _Requirements: 10.3_

- [x] 6. Implement `explain(tabletData, allowList, passageNumber, options)`
  - Modern rendering (Documented, origin "Modern rendering (original to this project)"), plain sense
    (Interpretation, "Plain sense (original to this project)"), the Truth_Note when the passage has one; deep adds
    the three witness layers, all exactly as recorded.
  - _Requirements: 2.1, 2.2, 2.3, 7.1, 7.5, 7.6_

- [x] 6.1 Write property test for Explain mode behavior and grounding
  - Property 2, `test/lumina-real-data.test.mjs` (Newton wording untouched, no Latin in everyday).
  - _Requirements: 2.2, 2.3, 7.1, 7.6_

- [x] 7. Implement `explore(tabletData, allowList, passageNumber, options)`
  - One Interpretation per recorded interpretation (passage's own first, modern readings flagged); none recorded
    gives one Documented line.
  - _Requirements: 3.1, 3.2, 7.2_

- [x] 7.1 Write property test for Explore interpretation count
  - Property 5, plus the real-data count for all 15 passages.
  - _Requirements: 3.1, 3.2_

- [x] 8. Implement `compareLayers` and `comparePassages`
  - `compareLayers(tabletData, allowList, passage, layerA, layerB, options)` and
    `comparePassages(tabletData, allowList, passageA, passageB, layerKey, options)` (the projector compares one
    layer across two passages). A missing, repeated or unknown target gives `emptyCompareError`.
  - _Requirements: 4.1, 4.2, 4.3, 8.3_

- [x] 8.1 Write property test for compare completeness and empty-target error
  - Property 6 and the empty-compare example.
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 9. Implement `factVsSpeculation(tabletData, allowList, passageNumber, options)`
  - Three sections built from the same Statement logic; Truth_Notes lead the Documented section; an empty section
    gets an explicit "none recorded" Statement.
  - _Requirements: 5.1, 5.2, 16.5_

- [x] 9.1 Write property test for fact-vs-speculation partition
  - Property 7, plus the real-data truth-note placement test.
  - _Requirements: 5.1, 5.2_

- [x] 10. Implement Statement/Label invariant guard and asset-unavailable short-circuit
  - `buildStatement` is the only Statement constructor (skips unrecognized labels, empty text, missing source
    ids). `options.assetUnavailable === true` returns `offlineAssetError` first.
  - _Requirements: 6.1, 6.4, 8.4_

- [x] 10.1 Write property test for the label invariant and malformed-field exclusion
  - Property 4 (fixtures with deliberately malformed notes).
  - _Requirements: 6.1, 6.4_

- [x] 10.2 Write property test for determinism and response shape
  - Property 1 (deep-equal twice, JSON round-trip equal).
  - _Requirements: 1.4, 1.5, 15.3_

- [x] 11. Implement `aboutDisclosure()`
  - Fixed mock-guide text (no network, no API key, no real language model); no passage argument.
  - _Requirements: 7.8, 11.1, 11.2_

- [x] 11.1 Write example test for the About disclosure and Modern_Rendering label text
  - _Requirements: 7.5, 11.1, 11.2_

- [x] 11.2 Write example tests for the four Ghost_Error exact strings
  - Compared with the quotes in `.kiro/steering/lumina-voice.md`.
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 12. Write static source-inspection tests for purity and security constraints
  - Engine: no `document`, `window`, `fetch`, `process.env`, `Math.random`, `Date`, `innerHTML`, `eval`, bare
    imports. Panel and boot: no `innerHTML`, `fetch`, URL literals or bare imports.
  - _Requirements: 1.2, 1.3, 12.1, 12.2, 12.3, 14.1, 14.2_

- [x] 13. Implement `toRenderModel(response)` and `aboutPanelRenderModel()` in `lumina-panel.mjs`
  - Plus `composeResponse` (projector state to engine call). Every content item has a string `labelText`;
    `ariaLive` is always `"polite"`; reduced motion turns the entrance animation flag off.
  - _Requirements: 6.2, 6.3, 13.1, 13.4_

- [x] 13.1 Write example test for the render model structure
  - `test/lumina-panel.test.mjs`.
  - _Requirements: 6.2, 6.3, 13.1_

- [x] 14. Implement the DOM panel and mount it into the projector
  - `createLuminaPanel` (text-only DOM through `el()`), `src/lumina/boot.mjs` (waits for `shelfReady`, replaces the
    "still lighting her lamp" placeholder, relays mode, asset-error and data-load-error events), the "Ask LUMINA"
    row button in `src/projector/render.mjs`, and the LUMINA / truth-note styles in `styles/library.css`.
    Covered with the fake DOM in `test/lumina-panel.test.mjs`.
  - _Requirements: 13.1, 13.4, 14.1, 15.1, 15.2, 17.1, 17.2, 17.3, 17.4_

- [x] 14.1 Feature the two truth notes
  - Frozen `TRUTH_NOTES` table (passages 2 and 3), built only when the data note exists; evidence quotes checked as
    substrings; idle-state buttons for both; shown in Explain, Fact vs speculation and Compare.
    `test/lumina-real-data.test.mjs` checks them against `data/tablet.json` and `research/sources.md`.
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6_

- [x] 15. Wire LUMINA into the page and verify
  - Strict CSP unchanged: `src/lumina/*` uses only same-origin modules and no inline script or style (checked by
    `test/security-scan.test.mjs`, which scans every `src/**/*.mjs`, and `projector-page.test.mjs`).
  - Checked in headless Chrome 156 against a local `python3 -m http.server`: LUMINA mounts, answers on select, shows
    both truth notes, Fact vs speculation, deep-study Latin evidence, and "Ask LUMINA" works at 1280, 1000 and 390
    px wide with no horizontal overflow and no console errors.
  - Colours reuse the contrast-tested pairs in `src/projector/colors.mjs`; every control is a native `button` with
    the global `:focus-visible` ring and a 44 px minimum target.
  - Not done: a real keyboard-only walkthrough and a screen-reader pass. Both are still worth doing before the demo.
  - _Requirements: 13.2, 13.3, 13.5, 14.3_

## Notes

- The 1541 side of the two truth notes: the verifier's first pass in `research/verification-log.md` did not read the
  1541 page image, so the 1541 half of differences 2 and 9 was "half-verified" there. On the implementation pass the
  page image (`assets/sources/tabula-smaragdina-petreius-1541.jpg`, p. 363) was read directly: it prints
  "meditatione unius" (abbreviated "meditatiōe") and "Quod est inferius, est sicut qd est superius", with no "as
  above, so below". The verification log now has a pass-2 section that records the same reading of the page image,
  and its Summary confirms differences 1 to 6, 8 and 9 on both sides.
- Tasks marked "property test" use the seeded `repeat()` helper; re-run a failure with `TEST_SEED=<seed> node --test`.
