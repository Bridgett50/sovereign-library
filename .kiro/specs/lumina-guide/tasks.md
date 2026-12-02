# Implementation Plan

## Overview

Builds the LUMINA engine (`assets/js/lumina.js`) and panel (`assets/js/lumina-panel.js`) from design.md,
in dependency order: Ghost_Error/validation primitives first, then each Action (Explain, Explore,
Compare, Fact_Vs_Speculation), then the shared Statement/label invariant guard, then the About
disclosure, then static purity/security checks, then the panel's render-model and DOM-mount layers, and
finally manual verification of the accessibility/security requirements that `node --test` cannot check.
Every automated step uses `node --test` with zero dependencies, per `tech.md`.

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
15 (manual wiring + a11y/security verification) depends on 14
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
    { "id": 6, "tasks": ["14"] },
    { "id": 7, "tasks": ["15"] }
  ]
}
```

## Tasks

- [ ] 1. Scaffold module files and fixtures
  - Create `assets/js/lumina.js` (engine) and `assets/js/lumina-panel.js` (panel) as empty ES modules with
    the exported function signatures from design.md (bodies may `throw new Error("not implemented")`).
  - Create `test/fixtures/tablet.sample.mjs` exporting a small hand-written Tablet_Data fixture (at least
    2 passages: one with translationNotes and interpretations non-empty, one with both empty) matching the
    shape in design.md, grounded in the facts in `research/sources.md`.
  - Create `test/fixtures/allowlist.sample.mjs` exporting a Rights_Allowlist fixture matching
    `rights-allowlist.md`'s ids.
  - _Requirements: 1.1, 7.1, 7.2, 7.3_

- [ ] 2. Implement passage/layer validation and Ghost_Error construction
  - Implement an internal `validatePassageNumber`, `validateLayerId`, and the four `GHOST_ERRORS` exact-text
    constants plus a `makeGhostError(type)` helper that never sets `openingLine` and never sets `label` on
    its single Statement.
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 9.3_

- [ ] 2.1 Write property test for unknown-passage domain and ghost-error shape
  - Generate many invalid Passage_Number values (out-of-range integers, non-integers, strings, `null`,
    `undefined`) and assert every engine entry point returns `unknownPassageError` with the exact fixed
    text and no `openingLine`.
  - _Requirements: 8.1, 9.3_
  - PBT

- [ ] 3. Implement provenance/allow-list checking
  - Implement an internal `isAllowed(provenanceId, allowlist)` and wire every Statement-building path to
    call it before emitting a Documented/Translation_Note Statement; on failure return
    `blockedSourceError`.
  - _Requirements: 7.3, 7.4, 8.2_

- [ ] 3.1 Write property test for allow-list grounding
  - Generate fixtures with a randomly-shrunk allow-list (some provenance ids removed) and assert every
    emitted Documented Statement's `provenanceId` is allowed, and requests needing a removed id return
    `blockedSourceError`.
  - _Requirements: 7.3, 7.4_
  - PBT

- [ ] 4. Implement the fixed Opening_Line table and deterministic selection
  - Implement `OPENING_LINES` (a short fixed array of theatrical lines) and a pure `pickOpeningLine(action,
    passageNumber)` selector used by every content-producing function; never used by Ghost_Error paths.
  - _Requirements: 9.1, 9.2, 9.3_

- [ ] 4.1 Write property test for opening-line determinism and error exclusion
  - For many valid requests, assert `openingLine` is always set, is a member of `OPENING_LINES`, and
    calling twice with the same arguments yields the same line; for the four Ghost_Error conditions,
    assert `openingLine` is absent.
  - _Requirements: 9.1, 9.2, 9.3_
  - PBT

- [ ] 5. Implement Mode resolution
  - Implement an internal `resolveMode(mode)` returning `"everyday"` for anything other than exactly
    `"deepStudy"`.
  - _Requirements: 10.3_

- [ ] 5.1 Write property test for mode default behavior
  - Generate many garbage Mode values (including `undefined`, `null`, numbers, random strings) and assert
    `resolveMode` output, and therefore engine output, matches the explicit `"everyday"` case.
  - _Requirements: 10.3_
  - PBT

- [ ] 6. Implement `explain(tabletData, allowlist, passageNumber, mode)`
  - Return the opening line plus a single Documented Statement from `modernRendering`; in `"deepStudy"`
    mode also include the `latinPetreius` and `latinNewton` Statements, each labelled Documented.
  - _Requirements: 2.1, 2.2, 2.3, 7.1, 7.5, 7.6_

- [ ] 6.1 Write property test for Explain mode behavior and grounding
  - For many generated passage fixtures and both modes, assert `"everyday"` omits Latin Statements and
    `"deepStudy"` includes exactly the Latin Petreius and Latin Newton Statements, and every emitted
    Statement's text matches the fixture field it came from (no alteration of Newton wording).
  - _Requirements: 2.2, 2.3, 7.1, 7.6_
  - PBT

- [ ] 7. Implement `explore(tabletData, allowlist, passageNumber, mode)`
  - Return one Interpretation Statement per entry in `interpretations`; if the array is empty, return a
    single Documented Statement with the fixed "no interpretations are recorded for that passage" text.
  - _Requirements: 3.1, 3.2, 7.2_

- [ ] 7.1 Write property test for Explore interpretation count
  - For many generated fixtures with 0..N interpretations, assert the Interpretation Statement count
    matches the fixture array length, and the zero-length case produces exactly one Documented "none
    recorded" Statement.
  - _Requirements: 3.1, 3.2_
  - PBT

- [ ] 8. Implement `compareLayers(tabletData, allowlist, passageNumber, layerIdA, layerIdB, mode)` and
      `comparePassages(tabletData, allowlist, passageNumberA, passageNumberB, mode)`
  - `compareLayers`: validate both layer ids belong to the four known Layer names; return both Layers'
    Documented Statements plus every recorded `translationNotes` entry as Translation_Note Statements.
  - `comparePassages`: validate both passage numbers; return one Modern_Rendering Documented Statement per
    passage.
  - Either function returns `emptyCompareError` when a target argument is missing/undefined.
  - _Requirements: 4.1, 4.2, 4.3, 8.3_

- [ ] 8.1 Write property test for compare completeness and empty-target error
  - For many generated passage fixtures, assert `compareLayers` includes both named layers and all
    translation notes, and `comparePassages` includes exactly one Modern_Rendering Statement per named
    passage; assert any call missing a second target returns `emptyCompareError`.
  - _Requirements: 4.1, 4.2, 4.3_
  - PBT

- [ ] 9. Implement `factVsSpeculation(tabletData, allowlist, passageNumber, mode)`
  - Build the `sections` object (`documented`, `translationNote`, `interpretation`) from the same
    Statement-building logic as `explain`/`explore`; any empty section gets an explicit "none recorded"
    Statement.
  - _Requirements: 5.1, 5.2_

- [ ] 9.1 Write property test for fact-vs-speculation partition
  - For many generated fixtures, assert every Statement the engine would produce for that passage appears
    in exactly one `sections` bucket, and an empty bucket is represented explicitly rather than omitted.
  - _Requirements: 5.1, 5.2_
  - PBT

- [ ] 10. Implement Statement/Label invariant guard and asset-unavailable short-circuit
  - Add a shared `buildStatement(field, label)` helper that is the only place a Statement object is
    constructed; it skips (returns `null`, filtered out) any field missing `text`/`provenanceId` or an
    unrecognized `label`. Add an `assetUnavailable` flag check at the top of every exported function that
    returns `offlineAssetError` when true.
  - _Requirements: 6.1, 6.4, 8.4_

- [ ] 10.1 Write property test for the label invariant and malformed-field exclusion
  - For many generated requests/fixtures (including fixtures with deliberately malformed/missing-label
    fields), assert every content Statement has exactly one of the three valid labels and malformed
    candidates never appear in output.
  - _Requirements: 6.1, 6.4_
  - PBT

- [ ] 10.2 Write property test for determinism and response shape
  - For many generated requests, call the same engine function twice and assert deep-equal results; assert
    the return value is always a plain object for both valid and invalid inputs.
  - _Requirements: 1.4, 1.5, 15.3_
  - PBT

- [ ] 11. Implement `aboutDisclosure()`
  - Return the fixed mock-guide disclosure Statement text (no network, no real model, local data only);
    require no passage argument.
  - _Requirements: 7.8, 11.1, 11.2_

- [ ] 11.1 Write example test for the About disclosure and Modern_Rendering label text
  - Assert `aboutDisclosure()` returns the exact mock-guide disclosure text and needs no arguments; assert
    every Modern_Rendering Statement carries the exact label text "Modern rendering (original to this
    project)".
  - _Requirements: 7.5, 11.1, 11.2_

- [ ] 11.2 Write example tests for the four Ghost_Error exact strings
  - One test per error condition (unknown passage, blocked source, empty compare, offline asset) asserting
    the Response's sole Statement text matches the exact wording from `lumina-voice.md` and the
    `type` field is set accordingly.
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 12. Write static source-inspection tests for purity and security constraints
  - Read `assets/js/lumina.js` and `assets/js/lumina-panel.js` as text in a test and assert the absence of
    `innerHTML`, `fetch(`, `XMLHttpRequest`, `process.env`, and any bare-specifier `import` (only relative
    imports allowed); additionally assert `lumina.js`'s source never references `document` or `window`.
  - _Requirements: 1.2, 1.3, 12.1, 12.2, 12.3, 14.1, 14.2_

- [ ] 13. Implement `toRenderModel(response)` and `aboutPanelRenderModel()` in `lumina-panel.js`
  - Pure functions turning a Response into the `RenderModel` shape from design.md: `ariaLive: "polite"`,
    `openingLine`, an `items` array where every item has a non-null `labelText` (derived from `label`, or
    `null` only permitted for... note: per design.md, content Statements always have a label, so
    `labelText` must always be a string for content Responses), and an `isError` flag.
  - _Requirements: 6.2, 6.3, 13.1_

- [ ] 13.1 Write property/example test for the render model structure
  - For one representative Response of each `type` (including all four Ghost_Error types), assert every
    `items` entry has a string `labelText` for content types, `ariaLive` is always `"polite"`, and
    `isError` is set correctly.
  - _Requirements: 6.2, 6.3, 13.1_

- [ ] 14. Implement `mount(rootElement, renderModel)` DOM application in `lumina-panel.js`
  - Apply the render model to real DOM nodes using only `textContent` assignment and attribute setters
    (`setAttribute`/property assignment), never `innerHTML`; set `aria-live`/`aria-atomic` on the container
    once; toggle a reduced-motion CSS class based on a `reducedMotion` boolean passed in by the caller
    (read once from `window.matchMedia` at the call site, not inside `lumina-panel.js`'s pure functions).
  - _Requirements: 13.1, 13.4, 14.1_
  - Not unit-tested (DOM application layer); verify manually per the Testing Strategy in design.md.

- [ ] 15. Wire LUMINA into the page and verify manually
  - Add the strict CSP meta tag's compatibility check (no relaxed directive needed for `lumina-panel.js`),
    confirm keyboard operability (tab to every control, activate with Enter/Space), confirm a visible focus
    ring on every control, and confirm body text contrast meets 4.5:1 against its background using the
    project's chosen colors.
  - _Requirements: 13.2, 13.3, 13.5, 14.3_
  - Manual verification only (no automated test per design.md's Testing Strategy); record the check in the
    repo's Kiro-evidence notes.

## Notes

- `data/tablet.json` and `data/rights-allowlist.json` are produced by a separate spec; this plan uses
  hand-written fixtures under `test/fixtures/` matching the shape in design.md so LUMINA's tests do not
  depend on that spec's completion. When the real data files land, add one integration test that loads
  them and re-runs the grounding properties (2, 3) against the real data, and update the `.config.kiro`
  evidence notes accordingly.
- Tasks marked PBT update their status via the PBT status tool after each run; tasks 14 and 15 are
  explicitly not automated and are verified manually per design.md's Testing Strategy.
- No task in this plan modifies `research/sources.md`, `data/rights-allowlist.json`'s steering copy, or
  any file outside `assets/js/lumina*.js` and `test/`.
