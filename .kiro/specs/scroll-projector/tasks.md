# Implementation Plan

## Overview

Builds the scroll-projector feature in dependency order: static shell and allow-list constant first,
then the Data_Builder and the generated `data/tablet.json`, then the DOM-free `Projector_State` module
and its example/property tests, then the mode store and pure view-model functions, then the DOM
rendering layer and app wiring, then security static checks, finishing with a full test run and a manual
QA pass for the behavior that `node --test` cannot exercise (animation, live contrast, real keyboard
focus, real viewport layout). Property-based test tasks are marked "Property test:" and use a small
seeded pseudo-random helper, per design.md's zero-dependency testing approach — no PBT library is added.

## Tasks

- [ ] 1. Scaffold the static app shell
  - [ ] 1.1 Create `index.html` with a strict CSP meta tag, Scroll container, Projector container,
        reserved `#lumina-panel` container, and a Credits panel container; load `src/main.mjs` as a
        module script
    - _Requirements: 12.1, 13.1, 15.1_
  - [ ] 1.2 Create `css/styles.css` with parchment/backdrop styling, CSS custom properties for colors
        (mirrored later into `src/colors.mjs`), a single responsive breakpoint collapsing the 3-column
        layer grid to 1 column, `--touch-target-min: 44px`, and `:focus-visible` styling applied to every
        interactive element
    - _Requirements: 3.2, 3.6, 10.2, 10.5, 11.1, 11.2, 11.3_
  - [ ] 1.3 Add `@media (prefers-reduced-motion: reduce)` rules disabling the unroll/beam animations
    - _Requirements: 3.5, 10.4_

- [ ] 2. Build the rights allow-list boundary
  - [ ] 2.1 Create `src/rights-allowlist.mjs` exporting `ALLOWED_SOURCE_IDS` mirrored from the
        `rights-allowlist` steering document
    - _Requirements: 13.3_

- [ ] 3. Build the Data_Builder and generate `data/tablet.json`
  - [ ] 3.1 Write `scripts/build-tablet-data.mjs` to parse the 15 `### Passage N` sections of
        `research/sources.md` into Latin_Layer, English_Layer, Modern_Layer, and
        Deep_Study_Latin_Witness fields, each with a Provenance object using an id from
        `ALLOWED_SOURCE_IDS`
    - _Requirements: 1.1, 1.2, 1.3, 1.7_
  - [ ] 3.2 Extend the Data_Builder to parse the 9 "Verified differences between witnesses" entries into
        `translationNotes` attached to the correct passage number (note 2 and note 3 both attach to
        passage 3), and the 3 "Interpretations" entries into a tablet-level `interpretations` array,
        labelling the psychological entry `modern: true`
    - _Requirements: 1.4, 1.5_
  - [ ] 3.3 Add a literal, manually authored `sourceRegion` table to the Data_Builder (one approximate
        bounding box per passage, `approximate: true`) and an `images` array covering petreius-1541 and
        khunrath-1609 with credit text and rights status
    - _Requirements: 1.6, 15.2_
  - [ ] 3.4 Make the Data_Builder fail loudly (non-zero exit, descriptive message, no file written) when
        a passage is missing a required field, and write `data/tablet.json` with stable key order and
        indentation on success
    - _Requirements: 1.8_
  - [ ] 3.5 Run the Data_Builder to generate the committed `data/tablet.json`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_
  - [ ] 3.6 Write `tests/build-tablet-data.test.mjs` covering the missing-field failure case against a
        deliberately truncated fixture copy of `research/sources.md`
    - _Requirements: 1.8_
  - [ ] 3.7 Property test: Data_Builder determinism — running the Data_Builder twice against an unchanged
        `research/sources.md` produces byte-identical output (Property 1, design.md)
    - _Requirements: 1.9_

- [ ] 4. Write data-integrity tests over `data/tablet.json`
  - [ ] 4.1 Write `tests/tablet-data.test.mjs` verifying exactly 15 passages, all four text fields
        non-empty per passage, every `Provenance.sourceId` in `ALLOWED_SOURCE_IDS`, every Layer/witness
        text present verbatim in `research/sources.md`, all 9 translation notes attached to a passage
        number 1-15, and all 3 interpretations labelled `"Interpretation"`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_
  - [ ] 4.2 In the same test file, verify every Modern_Layer label equals exactly "Modern rendering
        (original to this project)"
    - _Requirements: 1.7_

- [ ] 5. Implement the DOM-free Projector_State module
  - [ ] 5.1 Write `src/projector-state.mjs` with `select(n)`, `reveal()`, `enlarge(direction)`,
        `examine()`, `compare(request)`, `getState()`, and `subscribe(listener)`, with no reference to
        `document` or `window`, and a fixed `ZOOM_STEPS` array of at least 3 steps
    - _Requirements: 4.1, 4.3, 4.4, 5.3, 6.1, 14.1_
  - [ ] 5.2 Implement rejection behavior: `select` outside 1-15 retains the previous selection and sets
        `status = 'select-rejected'`; `reveal` with no selection sets `status = 'reveal-rejected'` and
        leaves reveal state unchanged; `compare` with fewer than two resolvable targets sets
        `status = 'compare-incomplete'` and leaves compare state unchanged; every attempt (including
        rejections) notifies subscribers
    - _Requirements: 4.2, 5.1, 8.3, 13.2_
  - [ ] 5.3 Implement `compare(request)` target normalization (sort layer names / passage numbers into a
        canonical order before storing) so the stored `targets` pair is identical regardless of input
        order
    - _Requirements: 8.1, 8.2, 8.4_
  - [ ] 5.4 Implement zoom reset to the default step whenever `select(n)` changes the selected passage
    - _Requirements: 6.4_
  - [ ] 5.5 Write `tests/projector-state.test.mjs` example cases: reveal rejected with no selection,
        compare rejected with 0 or 1 target, selecting a new passage while revealed updates the target,
        selecting a new passage resets zoom to default
    - _Requirements: 5.1, 5.4, 6.4, 8.3_
  - [ ] 5.6 Property test: selection stays in bounds — for random integers in `[-50, 65]`, `select(n)`
        only accepts `1 <= n <= 15` and otherwise retains the previous selection (Property 2, design.md)
    - _Requirements: 4.1, 4.2, 14.3_
  - [ ] 5.7 Property test: zoom stays in bounds — for random sequences of 1-30 `enlarge` calls,
        `zoomLevel` never leaves `[0, ZOOM_STEPS.length - 1]` and clamps rather than wraps (Property 3,
        design.md)
    - _Requirements: 6.2, 6.3_
  - [ ] 5.8 Property test: compare is order-independent — for random valid `(A, B)` compare requests,
        `compare(A, B)` and `compare(B, A)` record the same `targets` pair (Property 4, design.md)
    - _Requirements: 8.4, 14.4_
  - [ ] 5.9 Property test: general state invariants hold under random action sequences — for random
        sequences of 1-50 select/reveal/enlarge/compare calls, `selectedPassage`, `zoomLevel`, `compare`,
        and `status` always stay within their defined domains (Property 5, design.md)
    - _Requirements: 14.2_

- [ ] 6. Implement the mode store
  - [ ] 6.1 Write `src/mode-store.mjs` with `createModeStore(storage)` exposing `getMode()`/`setMode()`,
        defaulting to `'everyday'` when storage has no stored value, with `storage` injected for
        testability
    - _Requirements: 9.1, 9.5_
  - [ ] 6.2 Write tests covering the default-to-everyday case and a persistence round trip through a
        second store instance sharing the same fake storage
    - _Requirements: 9.1, 9.5_

- [ ] 7. Implement pure view-model functions
  - [ ] 7.1 Write `src/view-models.mjs` with `scrollViewModel(tabletData)` returning 3 aligned layers per
        passage for all 15 passages
    - _Requirements: 3.4_
  - [ ] 7.2 Add `hologramViewModel(tabletData, state)` returning the revealed passage's 3 primary layers
    - _Requirements: 5.3_
  - [ ] 7.3 Add `examineViewModel(tabletData, state, mode)` returning layers with provenance, labelled
        translation notes, a source region marked `approximate: true`, and a labelled interpretation
        entry only when one is associated with the passage
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  - [ ] 7.4 Add `compareViewModel(tabletData, state)` returning the two resolved Compare_Targets with
        provenance
    - _Requirements: 8.5_
  - [ ] 7.5 Add `modeViewModel(tabletData, state, mode)` excluding `deepStudy.latinWitness` and full
        citations/notes in Everyday mode, and including them in Deep-study mode
    - _Requirements: 9.2, 9.3, 9.4_
  - [ ] 7.6 Add `creditsViewModel(tabletData)` listing every Rights_Allowlist_Id referenced in
        `tabletData` with citation and rights status, including khunrath-1609
    - _Requirements: 15.1, 15.2_
  - [ ] 7.7 Write `tests/view-models.test.mjs` covering all six view-model functions against a small
        fixture tablet-data object
    - _Requirements: 3.4, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.5, 9.2, 9.3, 9.4, 15.1, 15.2_

- [ ] 8. Implement the contrast-checked color constants
  - [ ] 8.1 Write `src/colors.mjs` mirroring the body-text/background color pairs defined in
        `css/styles.css`
    - _Requirements: 10.5_
  - [ ] 8.2 Write a test computing the WCAG contrast ratio for each mirrored pair and asserting at least
        4.5:1
    - _Requirements: 10.5_

- [ ] 9. Implement DOM rendering (`src/render.mjs`)
  - [ ] 9.1 Render the Scroll from `scrollViewModel`: unroll animation on load (skipped when
        `prefers-reduced-motion: reduce` is detected), 15 passages in 3 aligned columns, using
        `createElement`/`textContent` only (no `innerHTML` with passage-derived strings)
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 12.3_
  - [ ] 9.2 Render Select/Reveal/Enlarge/Examine/Compare controls as real `<button>` elements with
        `aria-label`s from a single label map, each wired to the corresponding `Projector_State` action
    - _Requirements: 4.1, 5.2, 6.1, 7.1, 8.1, 8.2, 10.1, 10.3_
  - [ ] 9.3 Render the hologram, examine, and compare views from their view models, including the
        petreius-1541 source-region overlay and image credit/rights text for every image shown
    - _Requirements: 5.3, 7.3, 7.4_
  - [ ] 9.4 Render the Everyday/Deep-study toggle wired to `mode-store`, and re-render the active view
        whenever mode changes
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 9.5 Render the Credits panel from `creditsViewModel`, reachable via a keyboard-focusable control
        from any Projector view
    - _Requirements: 15.1, 15.2, 15.3_
  - [ ] 9.6 Handle asset/data failures: inline text error state when `fetch('data/tablet.json')` fails,
        and an image placeholder plus an emitted `'asset-error'` event when an image fails to load
        (see design.md Error Handling table; ghost-error wording is out of scope, owned by lumina-guide)
    - _Requirements: 13.2_

- [ ] 10. Wire the app together (`src/main.mjs`)
  - [ ] 10.1 Fetch `data/tablet.json`, construct `Projector_State` and the mode store, read
        `prefers-reduced-motion` once at startup, and perform the initial Scroll render
    - _Requirements: 3.1, 3.3, 3.5, 9.1_
  - [ ] 10.2 Bridge `Projector_State.subscribe` events to the `#lumina-panel` container (placeholder
        "mock guide" notice only; no response composition in this spec)
    - _Requirements: 13.1, 13.2_

- [ ] 11. Security static checks
  - [ ] 11.1 Write `tests/security-static.test.mjs` verifying the CSP meta tag disallows third-party
        script/style/font/connect origins, no `.mjs`/`.js` file under `src/` contains `eval(` or
        `new Function(`, no file assigns `innerHTML` with a variable, and no `src=`/`href=`/`url(` in
        `index.html`/`css/styles.css` points off-origin
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [ ] 12. Final pass
  - [ ] 12.1 Run the full `node --test` suite and confirm all example and property tests pass
    - _Requirements: 2.7, 14.2_
  - [ ] 12.2 Manually verify (not automatable under `node --test`): the unroll animation and cinematic
        backdrop, interactive-within-10-seconds load, keyboard reachability and focus rings on every
        control, responsive layout at 320px and desktop widths, and that the site runs unmodified under
        `python3 -m http.server`
    - _Requirements: 3.1, 3.2, 3.3, 10.1, 10.2, 11.1, 11.2, 11.3, 12.5_

## Task Dependency Graph

```
1. Scaffold shell ──────────────────────────────────────────────────────────┐
2. Rights allow-list boundary ──────────────────────┐                       │
                                                      v                      v
3. Data_Builder + tablet.json ──> 4. Data-integrity tests                   │
5. Projector_State (needs 2 for allow-list ids in compare/examine context)  │
6. Mode store (independent, needs only storage injection)                   │
7. View-models (needs 3 for fixture shape; informed by 5 and 6 state shape) │
8. Color constants (independent)                                           │
9. Render layer (needs 1, 3/7, 5, 6, 8) ─────────────────────────────────────┘
10. App wiring (needs 1, 3, 5, 6, 9)
11. Security static checks (needs 1, 9, 10 to exist as files to scan)
12. Final pass (needs everything above)
```

Suggested execution order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12. Tasks 2, 6, and 8 have no
dependency on 3/5/7 and may be done in any order relative to each other once task 1 exists.

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "2.1", "5.1", "6.1", "8.1"] },
    { "id": 1, "tasks": ["3.1", "5.2", "5.3", "5.4", "6.2", "8.2"] },
    { "id": 2, "tasks": ["3.2", "3.3", "5.5", "5.6", "5.7", "5.8", "5.9"] },
    { "id": 3, "tasks": ["3.4"] },
    { "id": 4, "tasks": ["3.5"] },
    { "id": 5, "tasks": ["3.6", "3.7", "4.1", "4.2", "7.1", "7.2", "7.3", "7.4", "7.5", "7.6"] },
    { "id": 6, "tasks": ["7.7"] },
    { "id": 7, "tasks": ["9.1", "9.2", "9.3", "9.4", "9.5"] },
    { "id": 8, "tasks": ["9.6", "10.1", "10.2"] },
    { "id": 9, "tasks": ["11.1"] },
    { "id": 10, "tasks": ["12.1", "12.2"] }
  ]
}
```

## Notes

- Property-test tasks (3.7, 5.6-5.9) implement the five correctness properties specified in design.md's
  **Correctness Properties** section, using a single hand-rolled seeded pseudo-random helper shared
  across `tests/`, per the project's zero-dependency `node --test` policy — no PBT library is added.
- Tasks 1.1-1.3, 9.*, and 12.2 touch visual/behavioral outcomes (animation, focus rings, real contrast,
  real viewport layout, keyboard tab order) that `node --test` cannot exercise without a browser; these
  are implemented per design.md's **Accessibility and Responsive Notes** and verified manually in 12.2,
  not by an automated test.
- Task 9.6 and 10.2 implement the `LUMINA_Extension_Point` seam and the data/asset error events; the
  sibling `lumina-guide` spec owns everything rendered inside `#lumina-panel` and all ghost-error wording.
- Task 2.1 and 3.1 implement the `provenance-rights` extension seam: `ALLOWED_SOURCE_IDS` is sourced from
  the steering document now and is designed to be re-pointed at `data/rights-allowlist.json` once that
  sibling spec delivers it, with no other call site changing.
