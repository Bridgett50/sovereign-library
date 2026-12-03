> Dec 2, 2026 update: the `newtonLatin` and `newtonEnglish` layers described below were replaced by one `newtonNote` layer (our own summary of Keynes MS 28 plus a link to the Indiana folio), because the Indiana University transcription may not be republished. The shipped data has three layers.

# Implementation Plan

## Overview

Builds the scroll-projector feature in dependency order: static shell first, then the tablet data (on
the canonical provenance-rights Data_Builder), then the DOM-free `Projector_State` module and its
example/property tests, then the mode store and pure view-model functions, then the DOM rendering layer
and app wiring, then security checks, finishing with a full test run and a manual QA pass for the
behavior that `node --test` cannot exercise (animation, live contrast, real keyboard focus, real
viewport layout). Property-based test tasks are marked "Property test:" and use the shared seeded
pseudo-random helper `test/fixtures/repeat.mjs`; no PBT library is added.

**Reconciliation (applied during implementation).** The `provenance-rights` spec was implemented first,
and its `data/tablet.json` shape (layers `latin1541`/`newtonLatin`/`newtonEnglish`/`modern` with
`sourceId` + `locator`, `notes[]` with `kind`/`text`/`sourceIds`, `images[]`) and its
`scripts/build-data.mjs` are canonical. Tasks 2 and 3 were re-scoped to reuse them instead of creating a
second allow-list constant, a second builder (`build-tablet-data.mjs`) or a second schema. Paths follow
the repo: tests live in `test/` (node --test default), styles in `styles/`, projector modules in
`src/projector/`. design.md was updated to match.

## Tasks

- [x] 1. Scaffold the static app shell
  - [x] 1.1 Update `index.html` with the strict CSP meta tag, the Scroll container (rollers, sheet,
        `#passages`), the Projector container (toolbar, `#stage`, `#projector-status`), the reserved
        `#lumina-mount` container, the Credits button and the `#atmosphere` host; load `src/main.mjs` as
        the single module script
    - _Requirements: 12.1, 13.1, 15.1_
  - [x] 1.2 Create `styles/library.css` with the night-library backdrop, parchment with deckled edges,
        wooden rollers, emerald projector beam and hologram stage, CSS custom properties for colors
        (mirrored into `src/projector/colors.mjs`), a single 720px breakpoint collapsing the 3-column
        layer grid to 1 column, `--touch-target-min: 44px`, and `:focus-visible` styling
    - _Requirements: 3.2, 3.6, 10.2, 10.5, 11.1, 11.2, 11.3_
  - [x] 1.3 Add `@media (prefers-reduced-motion: reduce)` rules disabling the unroll, beam, flicker and
        materialize animations
    - _Requirements: 3.5, 10.4_

- [x] 2. Use the canonical rights allow-list boundary
  - [x] 2.1 Reuse `data/rights-allowlist.json` and `scripts/validate.mjs` (provenance-rights) as the
        only allow-list; no second `ALLOWED_SOURCE_IDS` constant is created
    - _Requirements: 13.3, 13.4_

- [x] 3. Extend the canonical Data_Builder and regenerate `data/tablet.json`
  - [x] 3.1 Reuse `scripts/build-data.mjs` for the 15 passages' four layers (`latin1541`, `newtonLatin`,
        `newtonEnglish`, `modern`), each with `sourceId` + `locator` from the allow-list ids
    - _Requirements: 1.1, 1.2, 1.3, 1.7_
  - [x] 3.2 Reuse its parsing of the 9 verified differences into per-passage `notes[]` (difference 2 and
        3 both on passage 3) and the 3 tablet-level Interpretations (psychological marked
        `isModernReading`); extend it to parse each passage's `- Plain sense (original-2026):` line into
        `plainSense` and its `- Interpretation (original-2026):` line into a passage-specific
        Interpretation note (`p<N>-interp-passage`)
    - _Requirements: 1.4, 1.5_
  - [x] 3.3 Add the literal, manually authored `SOURCE_REGIONS` table (one approximate percent box per
        passage, `approximate: true`, checked against the printed lines of the 1541 page); images stay
        the canonical `IMAGES` constant (petreius-1541 source page, khunrath-1609 context)
    - _Requirements: 1.6, 15.2_
  - [x] 3.4 Keep the canonical fail-loudly behaviour (exit 2 naming passage and layer, no file written)
        and stable output; the two new lines are optional so existing fixtures still build
    - _Requirements: 1.8_
  - [x] 3.5 Run `node scripts/build-data.mjs` to regenerate the committed `data/tablet.json`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_
  - [x] 3.6 Missing-field failure is covered by `test/build-data-missing.test.mjs`; add coverage for
        the new fields in `test/build-data-real.test.mjs` and `test/build-data-fidelity.test.mjs`
    - _Requirements: 1.8_
  - [x] 3.7 Property test: Data_Builder determinism, covered by `test/build-data-idempotence.test.mjs`
        (Property 1, design.md)
    - _Requirements: 1.9_

- [x] 4. Write data-integrity tests over `data/tablet.json`
  - [x] 4.1 Write `test/tablet-data.test.mjs` verifying exactly 15 passages, all four layers non-empty
        and verbatim in `research/sources.md`, `plainSense` verbatim, every source id on the allow-list,
        all 9 difference notes attached to passages 1-15, and every Interpretation labelled and citing
        original-2026
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_
  - [x] 4.2 Verify the Modern layer display label is exactly "Modern rendering (original to this
        project)" (`test/view-models.test.mjs`, from the shared `LAYER_LABELS`)
    - _Requirements: 1.7_

- [x] 5. Implement the DOM-free Projector_State module
  - [x] 5.1 Write `src/projector/projector-state.mjs` with `select(n)`, `reveal()`, `enlarge(direction)`,
        `examine()`, `compare(request)`, `getState()`, and `subscribe(listener)`, with no reference to
        `document` or `window`, and a fixed 5-step `ZOOM_STEPS` array
    - _Requirements: 4.1, 4.3, 4.4, 5.3, 6.1, 14.1_
  - [x] 5.2 Implement rejection behavior (`select-rejected`, `reveal-rejected`, `examine-rejected`,
        `compare-incomplete`), each leaving the rest of the state unchanged and notifying subscribers
    - _Requirements: 4.2, 5.1, 8.3, 13.2_
  - [x] 5.3 Implement `compare(request)` target normalization (passage ascending, then canonical layer
        order) so the stored `targets` pair is identical regardless of input order
    - _Requirements: 8.1, 8.2, 8.4_
  - [x] 5.4 Reset zoom to the default step whenever `select(n)` changes the selected passage
    - _Requirements: 6.4_
  - [x] 5.5 Write `test/projector-state.test.mjs` example cases: reveal rejected with no selection,
        compare rejected with 0 or 1 target, selecting a new passage while revealed updates the target,
        selecting a new passage resets zoom to default, rejections notify subscribers
    - _Requirements: 5.1, 5.4, 6.4, 8.3_
  - [x] 5.6 Property test: selection stays in bounds (Property 2, design.md)
    - _Requirements: 4.1, 4.2, 14.3_
  - [x] 5.7 Property test: zoom stays in bounds and clamps (Property 3, design.md)
    - _Requirements: 6.2, 6.3_
  - [x] 5.8 Property test: compare is order-independent (Property 4, design.md)
    - _Requirements: 8.4, 14.4_
  - [x] 5.9 Property test: general state invariants under random action sequences (Property 5,
        design.md)
    - _Requirements: 14.2_

- [x] 6. Implement the mode store
  - [x] 6.1 Write `src/projector/mode-store.mjs` with `createModeStore(storage)` exposing
        `getMode()`/`setMode()`, defaulting to `'everyday'`, with `storage` injected
    - _Requirements: 9.1, 9.5_
  - [x] 6.2 Write `test/mode-store.test.mjs` covering the default case, a persistence round trip
        through a second store sharing the same fake storage, and a throwing storage
    - _Requirements: 9.1, 9.5_

- [x] 7. Implement pure view-model functions
  - [x] 7.1 Write `src/projector/view-models.mjs` with `scrollViewModel(tabletData, mode)` returning 3
        aligned layers per passage for all 15 passages
    - _Requirements: 3.4_
  - [x] 7.2 Add `hologramViewModel(tabletData, state, mode)` returning the revealed passage's 3 primary
        layers and its plain sense
    - _Requirements: 5.3_
  - [x] 7.3 Add `examineViewModel(tabletData, allowList, state, mode)` returning layers with provenance,
        labelled notes, a source region marked `approximate: true`, the 1541 image record, and the
        passage's labelled Interpretation
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  - [x] 7.4 Add `compareViewModel(tabletData, allowList, state)` returning the two resolved
        Compare_Targets with provenance
    - _Requirements: 8.5_
  - [x] 7.5 Add `modeViewModel(mode)` excluding the `newtonLatin` witness and full citations in Everyday
        mode, and including them in Deep-study mode
    - _Requirements: 9.2, 9.3, 9.4_
  - [x] 7.6 Add `creditsViewModel(tabletData, allowList)` listing every allow-list id referenced in the
        data with citation and rights status, including khunrath-1609
    - _Requirements: 15.1, 15.2_
  - [x] 7.7 Write `test/view-models.test.mjs` covering all view-model functions against a small fixture
        and the real data
    - _Requirements: 3.4, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.5, 9.2, 9.3, 9.4, 15.1, 15.2_

- [x] 8. Implement the contrast-checked color constants
  - [x] 8.1 Write `src/projector/colors.mjs` mirroring the text/background color pairs defined in
        `styles/library.css`
    - _Requirements: 10.5_
  - [x] 8.2 Write `test/projector-colors.test.mjs` checking each mirrored value against the stylesheet
        and asserting at least 4.5:1 for every pair
    - _Requirements: 10.5_

- [x] 9. Implement DOM rendering (`src/projector/render.mjs`)
  - [x] 9.1 Render the Scroll from `scrollViewModel` (unroll on load via CSS, skipped under reduced
        motion), 15 passages in 3 aligned columns, using `el()` (`createElement`/`textContent`) only
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 12.3_
  - [x] 9.2 Render Select (numeral buttons with arrow-key movement, prev/next, number field),
        Reveal/Enlarge/Examine/Compare controls as real `<button>`s with labels from the single `LABELS`
        map, each wired to the corresponding `Projector_State` action
    - _Requirements: 4.1, 5.2, 6.1, 7.1, 8.1, 8.2, 10.1, 10.3_
  - [x] 9.3 Render the hologram, examine and compare views from their view models, including the
        petreius-1541 page with the approximate region overlay, image credit/rights text, and the
        embedded provenance-rights Provenance_Panel
    - _Requirements: 5.3, 7.3, 7.4_
  - [x] 9.4 Render the Everyday/Deep-study toggle wired to `mode-store`, re-rendering the scroll and the
        active view when mode changes
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_
  - [x] 9.5 Open the provenance-rights Credits dialog from the header Credits button (keyboard
        reachable from any view), extended with a "Text and image sources" list from
        `creditsViewModel`; show the Khunrath engraving as atmosphere with its credit
    - _Requirements: 15.1, 15.2, 15.3_
  - [x] 9.6 Handle asset/data failures: LUMINA's offline-asset ghost line when the data fails to load,
        the shared image fallback when an image fails, and `shelf:data-load-error` /
        `shelf:asset-error` events on `#lumina-mount`
    - _Requirements: 13.2_

- [x] 10. Wire the app together (`src/main.mjs`)
  - [x] 10.1 Load data through `loadShelfData` (the page's only fetch), construct `Projector_State`
        and the mode store, read `prefers-reduced-motion` once at startup, and render
    - _Requirements: 3.1, 3.3, 3.5, 9.1_
  - [x] 10.2 Publish the LUMINA_Extension_Point (`src/projector/lumina-bridge.mjs`: `shelfReady` and
        `shelf:*` events on `#lumina-mount`), leaving only the mock-guide placeholder in the mount
    - _Requirements: 13.1, 13.2_

- [x] 11. Security static checks
  - [x] 11.1 The provenance-rights `test/security-scan.test.mjs` already scans every file under `src/`
        and `scripts/` (CSP, no eval / new Function / innerHTML, same-origin only, fetch only in
        `src/provenance/mount.mjs`); add `test/projector-page.test.mjs` for the page shell, the single
        module entry point, the LUMINA mount, system fonts, and the render layer
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [x] 12. Final pass
  - [x] 12.1 Run the full `node --test` suite and `node scripts/validate.mjs`; both pass
    - _Requirements: 2.7, 14.2_
  - [x] 12.2 Manually verify in headless Chrome under `python3 -m http.server`: the unroll animation
        and backdrop, interactive state within 10 seconds (data ready in under 0.3 s locally), keyboard
        reachability and focus rings, no horizontal overflow at 375px, desktop layout at 1440px,
        reduced-motion end state, and the 15 source regions against the page image
    - _Requirements: 3.1, 3.2, 3.3, 10.1, 10.2, 11.1, 11.2, 11.3, 12.5_

## Notes

- Property-test tasks (3.7, 5.6-5.9) implement the five correctness properties in design.md using
  `test/fixtures/repeat.mjs` (seeded; re-run with `TEST_SEED=<seed> node --test`).
- Tasks 1.*, 9.* and 12.2 are visual/behavioral and were verified manually in a real browser, not by
  `node --test`.
- The sibling `lumina-guide` spec owns everything rendered inside `#lumina-mount`.

## QC pass 1 fixes

Source: `docs/qc-report-pass1.md` (independent judge, pass 1), Design and rights defects. Each item has tests in
`test/qc-pass1-path-focus.test.mjs` or `test/khunrath-rights.test.mjs`.

- [x] 13. One clear path
  - [x] 13.1 "Begin with passage 1" is the single primary action on first load: a larger gold button in the
        intro (`#path`, first tab stop after Credits) with the one-line cue "1 Choose a passage, 2 LUMINA
        explains, 3 Examine the 1541 page" beneath it (`pathBlock` in `render.mjs`, `PATH_CUE` in `view-models.mjs`)
  - [x] 13.2 Until a passage is selected, the toolbar actions (Reveal, Examine, Compare), zoom, Deep study and
        the LUMINA truth-note picks are visually demoted by `body[data-selection="none"]` rules (flat, smaller,
        muted text at AA contrast). Nothing is hidden or disabled, so all stay keyboard reachable
  - [x] 13.3 After selection the Begin button and cue give way to a three-step progress cue
        (`pathViewModel`: done / current / todo, `aria-current="step"`, "(done)" and "(you are here)" for
        screen readers)
- [x] 14. Focus and live regions
  - [x] 14.1 Reveal, examine, compare and Deep study move focus to the new view's heading
        (`#view-heading`, `tabindex="-1"`); the credits dialog moves focus to its own heading
        (`#credits-heading`, `tabindex="-1"`) on open and returns it to the Credits button on close
        (standard modal pattern, so the opener, not the previous view's heading, receives focus on close)
  - [x] 14.2 Only short lines reach the polite status region (`announcement`, `modeAnnouncement`):
        "Passage 3 revealed", "Passage 3 examined", "Comparison projected", "Deep study on", "Credits closed".
        The credits dialog announces "Credits opened" from a status line inside the dialog
  - [x] 14.3 `aria-live` removed from `#stage` and from the LUMINA body; LUMINA is no longer a live region
        (`ariaLive: "off"` in the render model). The only live regions are the status line, the zoom
        output and the credits dialog's status line
- [x] 15. Mobile 375px
  - [x] 15.1 "Jump to LUMINA" link (`#jump-lumina`) appears under the status line once a passage is selected,
        below the 1100px two-column breakpoint; it focuses LUMINA's name
  - [x] 15.2 Checked in headless Chrome at 375x812 for idle, Begin, examine, jump, compare form and credits:
        `scrollWidth` equals `clientWidth` in every state and no element extends past the viewport. The
        toolbar wraps into rows. Not covered: a real screen-reader pass and a real touch device
- [x] 16. Khunrath rights wording
  - [x] 16.1 `data/rights-allowlist.json` row, `IMAGES` in `scripts/build-data.mjs` and the rebuilt
        `data/tablet.json` read "Public domain in the United States (per Houghton Library, via Wikimedia
        Commons)" with the citation "Typ 620.09.482, Houghton Library, Harvard University"; README table
        updated; allow-list parity with `.kiro/steering/rights-allowlist.md` still passes
  - [x] 16.2 Existing tests that pinned the old wording (`models-unit`, `panels-unit`, `tablet-data`, and the
        credits-dialog focus test) updated to the new behaviour
- [x] 17. `node --test` (240 tests) and `node scripts/validate.mjs` pass
