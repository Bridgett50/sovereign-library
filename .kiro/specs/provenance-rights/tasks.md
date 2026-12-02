# Implementation Plan: provenance-rights

## Overview

This plan builds the provenance and rights-enforcement layer in the order the repo can stay working at every
step: allow-list data and shared constants first, then the data builder and `data/tablet.json`, then the
validator core and CLI, then the hook scripts and `.kiro/hooks/*.json`, then the provenance and credits models
and panels, then the wiring into the page. Everything is plain ES modules (`.mjs`), no dependencies, no build
step, no network, per `tech.md`. The implementation language is JavaScript (the design uses concrete JS, so no
language question is needed).

Each production task is followed by its test sub-tasks (marked optional with `*`). Property tests use Node's
built-in runner with hand-rolled generators and at least 100 iterations, tagged
`Feature: provenance-rights, Property N: <title>`.

Decisions made while planning that the implementer should keep:

- `research/sources.md` has no per-passage notes. The Data_Builder derives Notes from its two sections: each
  numbered item under "Verified differences between witnesses" becomes a `Documented` or `Translation note`
  Note on the passage named in the item's "Passage N:" prefix (item 9 has no prefix but says "passage 2", so it
  attaches to passage 2). The three bullets under "Interpretations the app may offer" become `Interpretation`
  Notes (`sourceIds: ["original-2026"]`) attached to every passage, with ids like `p1-interp-psych`. The
  psychological bullet gets `isModernReading: true`. Note text is copied from the file, not rewritten.
- The two `images[]` entries (Petreius 1541 page, Khunrath 1609 engraving) are authored once as a constant in
  `scripts/build-data.mjs` and emitted unchanged on every run, so regeneration stays idempotent.
- The repo has no `index.html` yet. Task 10.2 creates a minimal shell that holds the CSP, the Credits button and
  the Provenance mount point. The `scroll-projector` spec extends that file.
- Tests that need a DOM use a small hand-written fake DOM (`test/fixtures/fake-dom.mjs`), because no DOM library
  may be installed.

## Tasks

- [x] 1. Allow-list data and shared constants
  - [x] 1.1 Create `data/rights-allowlist.json`
    - Shape `{"version": 1, "sources": [{id, what, rights, whereVerified}]}` with the four Sources in
      Steering_Table order (`petreius-1541`, `newton-keynes-28`, `khunrath-1609`, `original-2026`).
    - Copy each `what`, `rights` and `whereVerified` cell from `.kiro/steering/rights-allowlist.md` verbatim,
      with Markdown emphasis markers removed and surrounding whitespace trimmed.
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [x] 1.2 Create `src/shared/ghost-messages.mjs` and `src/shared/dom.mjs`
    - `ghost-messages.mjs` exports the four fixed LUMINA strings as `UNKNOWN_PASSAGE`, `GHOST_ERROR`,
      `EMPTY_COMPARE` and `OFFLINE_ASSET`, with the exact text from `lumina-voice.md`.
    - `dom.mjs` exports `el(tag, { attrs = {}, text } = {}, children = [])`. It sets attributes with
      `setAttribute` and text with `textContent` only. It never touches `innerHTML` or any HTML-parsing API.
    - _Requirements: 5.5, 7.8, 8.3, 13.3, 13.5_

- [x] 2. Data builder and `data/tablet.json`
  - [x] 2.1 Implement `scripts/build-data.mjs`
    - Export pure `parseSourcesDoc(markdownText)` and `buildTabletData(parsed)`.
    - `parseSourcesDoc` reads each `### Passage N` section's four bullets (`Latin (petreius-1541)`,
      `Latin (newton-keynes-28, f. 6r)`, `English (newton-keynes-28, f. 2r–v, normalized)`,
      `Modern rendering (original-2026)`). It takes the text after the first `:` verbatim, with only the line
      ending stripped, and takes the locator from the parenthetical (`p. 363` for the 1541 layer, and the
      literal `this project, 2026` for `modern`).
    - Derive Notes from the "Verified differences" and "Interpretations" sections as described in the Overview.
    - Emit the two authored `images[]` entries as a constant, including `extraCaption`, `credit`,
      `rightsStatus` and `role` (`source-page` and `context`).
    - The CLI reads only `research/sources.md`, writes `data/tablet.json` as
      `JSON.stringify(data, null, 2) + "\n"` with a stable key order, and writes to a temp file then renames,
      so a failed run leaves no partial file. It exits 2 and names the missing passage number and/or Layer on
      stderr when a section or line is missing. No network access.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 4.1, 4.6, 7.5, 7.6_

  - [x] 2.2 Generate `data/tablet.json` from the real `research/sources.md`
    - Run the builder CLI and commit the output. Confirm it holds 15 passages, four Layers each, and the two
      images, and that a second run is byte-identical.
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 3.1_

  - [x]* 2.3 Write property test for sources.md extraction fidelity
    - Create `test/fixtures/repeat.mjs` (a `repeat(100, fn)` helper with a printed seed) and
      `test/fixtures/gen-sources-md.mjs`. Put the test in `test/build-data-fidelity.test.mjs`.
    - **Property 3: Sources.md extraction fidelity**
    - **Validates: Requirements 2.2, 2.3, 2.4**

  - [x]* 2.4 Write property test for Data_Builder idempotence
    - In `test/build-data-idempotence.test.mjs`.
    - **Property 4: Data_Builder idempotence**
    - **Validates: Requirements 2.5**

  - [x]* 2.5 Write property test for missing-item reporting
    - In `test/build-data-missing.test.mjs`. Remove a random passage section or Layer line and assert exit
      status 2 with the removed passage and/or Layer named on stderr.
    - **Property 5: Data_Builder reports the exact missing item**
    - **Validates: Requirements 2.6**

  - [x]* 2.6 Write unit tests for the real build
    - In `test/build-data-real.test.mjs`. Build the real `research/sources.md` into a temp directory and assert
      15 passages, the literal locators (`p. 363`, `f. 6r`, `f. 2r–v`, `this project, 2026`), text equal to the
      source lines, the nine Documented/Translation notes, and three Interpretation notes per passage.
    - _Requirements: 2.2, 2.3, 2.4, 3.1, 4.1, 15.2_

- [x] 3. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Validator core and CLI
  - [x] 4.1 Implement the shared validator foundations
    - `scripts/checks/file-source.mjs`: `createFsSource(rootDir)` (reads only inside the root, rejects paths that
      escape after `..` and symlink resolution, no network) and `createOverlaySource(base, overrides)` (a `null`
      override means deleted).
    - `scripts/checks/violation.mjs`: `GHOST_ERROR` (imported from `src/shared/ghost-messages.mjs`),
      `makeViolation({ rule, file, location, message })` and `formatReport(violations)`. The report is the
      Ghost_Error first line plus one detail line per Violation with file, location and message, and is empty
      when there are no Violations.
    - _Requirements: 8.3, 8.6, 8.7, 8.8_

  - [x] 4.2 Implement `scripts/checks/allow-list.mjs`
    - Check the four fixed ids, the four string fields, no duplicate ids, and parity with the Steering_Table.
      Parse the table with a small purpose-built row splitter. Normalize cells by stripping Markdown emphasis
      markers and trimming whitespace. Skip the parity check if the Steering_Table file does not exist.
    - Report a Violation for a missing file, invalid JSON, or a missing field. Never throw.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 8.5_

  - [x] 4.3 Implement `scripts/checks/tablet-schema.mjs`
    - Check shape and reference integrity: Layer and Image `sourceId` present and on the Allow_List; Layer
      `locator` present; Note `kind` is one of the three values with non-empty `text` and a non-empty
      `sourceIds`; Interpretation Notes cite `original-2026`; Image `credit` and `rightsStatus` present;
      passage numbers are integers 1 to 15 with no duplicates.
    - Guard every nested read with type checks so one bad item yields one Violation and the rest are still
      checked. Missing or invalid JSON yields one Violation naming `data/tablet.json`.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 7.7, 9.6, 9.7, 9.8_

  - [x] 4.4 Implement `scripts/checks/source-rules.mjs`
    - Fixed Layer-key to source mapping (`latin1541`→`petreius-1541`, `newtonLatin` and
      `newtonEnglish`→`newton-keynes-28`, `modern`→`original-2026`). No Layer or Note may cite `khunrath-1609`.
      An Image citing `khunrath-1609` needs `role: "context"`. An Image citing `petreius-1541` needs
      `role: "source-page"`. An Image citing `original-2026` is accepted as original art.
    - _Requirements: 3.5, 3.6, 3.7, 3.8, 9.5_

  - [x] 4.5 Implement `scripts/checks/assets.mjs`
    - Every file under `assets/` is named by some `images[].file` and vice versa. No `file` is absolute,
      outside `assets/`, or contains a `..` segment. No duplicate image `id` or `file`. Report a Violation for
      any symbolic link under `assets/`.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.9_

  - [x] 4.6 Implement `scripts/checks/index.mjs` and the `scripts/validate.mjs` CLI
    - `runAllChecks(fileSource)` loads the Allow_List and Tablet_Data once, treats an unreadable one as empty so
      the other checks still run, runs the four check modules in a fixed order, and returns `Violation[]`.
    - `scripts/validate.mjs` exports the same function for tests and has a thin CLI. It builds
      `createFsSource(rootArg ?? process.cwd())`. It prints a one-line success message and exits 0, or writes
      `formatReport` to stderr and exits 2.
    - Run the CLI against the real repo and confirm exit 0.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.6, 8.7, 8.8, 9.6_

  - [x]* 4.7 Write property test for allow-list schema oracle equivalence
    - In `test/allow-list-schema.test.mjs`, with an independent reference predicate.
    - **Property 1: Allow-list schema oracle equivalence**
    - **Validates: Requirements 1.1, 1.2, 1.4, 1.6**

  - [x]* 4.8 Write property test for allow-list text normalization
    - In `test/allow-list-normalize.test.mjs`.
    - **Property 2: Allow-list text normalization equivalence**
    - **Validates: Requirements 1.3**

  - [x]* 4.9 Write unit tests for allow-list parity
    - In `test/allow-list-parity.test.mjs`. The real file matches the Steering_Table. Add failing cases for an
      added Source, a removed Source and an edited cell. Add an absent Steering_Table case that skips parity.
      Use temp directories.
    - _Requirements: 1.3, 1.5, 1.6, 8.5, 15.3, 15.10_

  - [x]* 4.10 Write property test for tablet-data shape and reference integrity
    - Create `test/fixtures/gen-tablet.mjs` (a clean-fixture generator, plus one-fault injection from the
      families listed in the design). Add a unit assertion that a clean fixture yields zero Violations. Put the
      test in `test/validator-schema.test.mjs`.
    - **Property 6: Tablet-data shape and reference-integrity oracle equivalence**
    - **Validates: Requirements 3.2, 3.3, 3.4, 4.1, 4.2, 7.7, 9.7**

  - [x]* 4.11 Write property test for the layer-to-source mapping
    - In `test/validator-layer-mapping.test.mjs`.
    - **Property 7: Layer-to-source mapping invariant**
    - **Validates: Requirements 3.5**

  - [x]* 4.12 Write property test for source-specific role constraints
    - In `test/validator-roles.test.mjs`.
    - **Property 8: Source-specific role constraints**
    - **Validates: Requirements 3.6, 3.7, 3.8**

  - [x]* 4.13 Write property test for Interpretation notes citing the modern source
    - In `test/validator-interpretation.test.mjs`.
    - **Property 9: Interpretation notes must cite the modern source**
    - **Validates: Requirements 4.3**

  - [x]* 4.14 Write property test for asset and Image_Entry correspondence
    - In `test/validator-assets-correspondence.test.mjs`, using temp directories.
    - **Property 21: Asset-file and Image_Entry correspondence**
    - **Validates: Requirements 9.1, 9.2, 9.4**

  - [x]* 4.15 Write property test for asset path containment
    - In `test/validator-asset-paths.test.mjs`.
    - **Property 22: Asset paths cannot escape `assets/`**
    - **Validates: Requirements 9.3**

  - [x]* 4.16 Write property test that the Validator never throws
    - In `test/validator-no-throw.test.mjs`.
    - **Property 23: The Validator never throws on malformed input**
    - **Validates: Requirements 9.8**

  - [x]* 4.17 Write property test for exit status tracking fixture validity
    - In `test/validator-exit-status.test.mjs`. Spawn the CLI against temp-directory fixtures.
    - **Property 19: Validator exit status tracks fixture validity**
    - **Validates: Requirements 8.1, 8.2**

  - [x]* 4.18 Write property test for stderr structure
    - In `test/validator-stderr-format.test.mjs`.
    - **Property 20: Stderr structure is Ghost_Error plus one line per violation**
    - **Validates: Requirements 8.3, 10.6**

  - [x]* 4.19 Write unit tests for the Validator on real and failing fixtures
    - In `test/validator-unit.test.mjs`. Run the CLI on the real repo and assert exit 0. Add one failing
      fixture for each rule in Requirements 3, 4, 7 and 9, asserting exit 2 and the exact Ghost_Error as the
      first stderr line. Add a symlink-under-`assets/` fixture, a missing `tablet.json` fixture, and a
      missing-file Allow_List fixture.
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.2, 4.3, 7.7, 8.1, 8.2, 8.3, 9.1, 9.2, 9.3, 9.4, 9.6, 9.9, 15.4, 15.5_

- [x] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Hook scripts and Kiro hook files
  - [x] 6.1 Implement `scripts/hooks/guard-write.mjs`
    - Export `decide(payloadJsonText, rootDir) -> { exitCode, stderr }`. Empty or invalid JSON gives exit 1 with
      a diagnostic. A missing `tool_input.path` gives exit 0 with no output.
    - Resolve the path against the root with the same containment and symlink normalization as
      `createFsSource`. Outside `data/` and `assets/` gives exit 0.
    - `data/tablet.json`: run `runAllChecks` over `createOverlaySource` with `tool_input.text`.
      `data/rights-allowlist.json`: same overlay, running only the allow-list check. A path under `assets/`:
      confirm the on-disk `tablet.json` has an `images[]` entry whose `file` equals the path and whose
      `sourceId` is on the on-disk Allow_List.
    - Any Violation gives exit 2 with `formatReport` on stderr. Otherwise exit 0.
    - The CLI entry reads stdin, calls `decide`, writes stderr, and exits. A top-level `try/catch` logs and exits
      1 on an unexpected throw.
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11_

  - [x] 6.2 Implement `scripts/hooks/run-tests.mjs`
    - Spawn `node --test`, pass stdout and stderr through unchanged, exit with the child's exit code, and write
      no file. A top-level `try/catch` logs and exits 1.
    - _Requirements: 11.3, 11.4_

  - [x] 6.3 Create `.kiro/hooks/rights-guard.json` and `.kiro/hooks/run-tests.json`
    - `rights-guard.json`: one `PreToolUse` hook, `matcher` `^(fs_write|write)$`, command
      `node scripts/hooks/guard-write.mjs`, `timeout` 30, `enabled` true.
    - `run-tests.json`: a `PostToolUse` hook with the same `write` matcher and a `PostFileSave` hook with
      matcher `\.(mjs|js|json|html|css|md)$`. Both run `node scripts/hooks/run-tests.mjs`, with `timeout` 30
      and `enabled` true.
    - All files use `"version": "v1"`. No command makes a network request or reads a secret. Confirm neither
      file is listed in `.gitignore` (edit `.gitignore` if it is).
    - _Requirements: 10.1, 11.1, 11.2, 12.1, 12.2, 12.3, 12.4, 12.5_

  - [x]* 6.4 Write property test for the Write_Guard allowing unrelated paths
    - In `test/write-guard-outside.test.mjs`.
    - **Property 24: Write_Guard allows anything outside `data/` and `assets/`**
    - **Validates: Requirements 10.2**

  - [x]* 6.5 Write property test for Write_Guard and Validator verdict equivalence
    - In `test/write-guard-equivalence.test.mjs`.
    - **Property 25: Write_Guard verdicts match the Validator on the same overlay content**
    - **Validates: Requirements 10.3, 10.4**

  - [x]* 6.6 Write property test for the Write_Guard asset-write mapping check
    - In `test/write-guard-assets.test.mjs`.
    - **Property 26: Write_Guard asset-write mapping check**
    - **Validates: Requirements 10.5**

  - [x]* 6.7 Write property test for Write_Guard path normalization
    - In `test/write-guard-paths.test.mjs`, including symlink spellings in temp directories.
    - **Property 27: Write_Guard path normalization is equivalence-preserving**
    - **Validates: Requirements 10.8**

  - [x]* 6.8 Write property test for unparsable stdin
    - In `test/write-guard-stdin.test.mjs`.
    - **Property 28: Write_Guard treats unparsable stdin as exit 1**
    - **Validates: Requirements 10.9**

  - [x]* 6.9 Write unit tests for the eight Write_Guard scenarios
    - In `test/write-guard-unit.test.mjs`, piping JSON to the real CLI with stdin. Cases: 0 for an unrelated
      path; 0 for a valid `tablet.json`; 2 for an unknown `sourceId`; 2 for a missing `sourceId`; 2 for an
      unmapped `assets/` path; 2 for an altered Allow_List; 1 for invalid JSON on stdin; 0 for a payload with
      no path. Assert the Ghost_Error is the first stderr line on every exit 2.
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.9, 10.10, 15.6_

  - [x]* 6.10 Write unit tests for the hook files
    - In `test/hooks-format.test.mjs`. Valid JSON, `version` `v1`, non-empty `hooks`, required fields, valid
      `matcher` regexes, the `rights-guard.json` and `run-tests.json` entries, commands point to scripts that
      exist, no network or secret use in commands, and neither file is excluded by `.gitignore`.
    - _Requirements: 10.1, 11.1, 11.2, 12.1, 12.2, 12.3, 12.4, 12.5, 15.7_

- [x] 7. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Provenance and credits models
  - [x] 8.1 Implement `src/provenance/provenance-model.mjs`
    - Export `getProvenance(tabletData, allowList, passageNumber)`. It is pure, reads only its two data
      arguments, and mutates nothing.
    - A valid passage returns one record per Layer with `layerKey`, display `label`, `sourceId`, `what`,
      `rights`, `whereVerified`, `locator`, and `disclosure` (the Assumption-10 text, non-null only for
      `original-2026`). It also returns the Notes with `kind`, `text`, `isModernReading` and resolved
      `sources`, in `sourceIds` order.
    - Layer labels are the fixed text of Requirements 4.7 to 4.9.
    - Any value that is not an integer 1 to 15 returns `records: []`, `notes: []` and the unknown-passage
      ghost message. It never throws.
    - _Requirements: 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [x] 8.2 Implement `src/credits/credits-model.mjs`
    - Export `getCredits(tabletData, allowList)`. It returns one record per `images[]` entry, in the same order,
      with `imageId`, `file`, `title`, `credit`, `rightsStatus`, `role`, `extraCaption`, and the resolved
      `source` (`id`, `what`, `rights`, `whereVerified`). Pure, no DOM.
    - _Requirements: 7.1, 7.5, 7.6, 13.3_

  - [x]* 8.3 Write property test for note source resolution
    - In `test/provenance-model-notes.test.mjs`.
    - **Property 12: Provenance_Model notes resolve every cited source**
    - **Validates: Requirements 5.3**

  - [x]* 8.4 Write property test for modern-rendering disclosure
    - In `test/provenance-model-disclosure.test.mjs`.
    - **Property 13: Modern-rendering disclosure is attached exactly where expected**
    - **Validates: Requirements 5.4**

  - [x]* 8.5 Write property test for invalid passage numbers
    - In `test/provenance-model-invalid.test.mjs`. Include negatives, 0, 16, non-integers, strings, `null`,
      `undefined` and `NaN`.
    - **Property 14: Invalid passage numbers always produce the ghost message and no records**
    - **Validates: Requirements 5.5**

  - [x]* 8.6 Write property test for pure-function determinism
    - In `test/determinism.test.mjs`. Cover `getProvenance`, `getCredits` and `runAllChecks`.
    - **Property 15: Pure-function determinism**
    - **Validates: Requirements 5.6, 8.8**

  - [x]* 8.7 Write unit tests for the models
    - In `test/models-unit.test.mjs`, without a DOM. Cover the fixed label text, the disclosure text, the
      unknown-passage message, and the two seeded images' credit, rights and extra caption sentences. The real
      `getProvenance` result for each of passages 1 to 15 has four records.
    - _Requirements: 4.7, 4.8, 4.9, 5.1, 5.2, 5.4, 5.5, 7.1, 7.5, 7.6, 15.8_

- [x] 9. Provenance and Credits panels
  - [x] 9.1 Implement `src/provenance/provenance-panel.mjs`
    - Export `createProvenancePanel(container)` returning `{ show(passageNumber, { deepStudy }), showEmptyPrompt(),
      element }`. Also export the helpers `renderLayerEntry(record)` and `renderNote(note)`, so tests can
      call them directly.
    - Build all content with `el()` and `textContent`. Use an `<h2>` "Provenance" heading.
    - Show `latin1541`, `newtonEnglish` and `modern` always, and `newtonLatin` only when `deepStudy` is true,
      plus full Source citation text in deep-study mode. Each entry shows the label, `what`, `rights`,
      `locator`, `whereVerified` and the disclosure when present.
    - A `whereVerified` starting with `http://` or `https://` becomes an `<a>` with that exact text,
      `rel="noopener noreferrer"` and `target="_blank"`. Anything else is plain text.
    - Each Note shows a `<span class="label">` with the exact Statement_Label as real text, plus the words
      "modern reading" when `isModernReading` is true.
    - `showEmptyPrompt()` shows "Select a passage from 1 to 15 to see its provenance." An invalid passage shows
      the unknown-passage ghost message.
    - _Requirements: 4.4, 4.5, 4.6, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 13.3, 13.5, 14.2, 14.4_

  - [x] 9.2 Implement `src/credits/credits-panel.mjs`
    - Export `createCreditsPanel(tabletData, allowList)` returning `{ open(returnFocusEl), close(), element }`,
      a hidden-until-opened dialog-style panel with an accessible name and a close button.
    - Each Image_Entry renders as a `<figure>` with an `<img>` whose `alt` includes the image `title` and the
      Source `what`, and a `<figcaption>` with `credit`, `rightsStatus` and `extraCaption`. `<img>` gets an
      error handler that swaps in `OFFLINE_ASSET` text while the caption stays visible.
    - `open()` moves focus to the first interactive element and traps Tab and Shift+Tab. `Escape` or the close
      button calls `close()`, which returns focus to `returnFocusEl`.
    - Build with `el()` and `textContent` only.
    - _Requirements: 7.2, 7.3, 7.5, 7.6, 7.8, 7.9, 13.3, 13.5, 14.1, 14.2, 14.3, 14.8_

  - [x]* 9.3 Write property test for statement labels
    - Create `test/fixtures/fake-dom.mjs`, a minimal fake DOM (`createElement`, `setAttribute`, `textContent`,
      `appendChild`, a tree walker and a simple selector helper) installed on `globalThis.document`. Put the
      test in `test/panel-labels.test.mjs`.
    - **Property 10: Statement labels render as visible, assistive-tech-exposed text**
    - **Validates: Requirements 4.4, 6.2, 14.4**

  - [x]* 9.4 Write property test for provenance completeness and traceability
    - In `test/panel-provenance-completeness.test.mjs`. Cover both `getProvenance` records and the rendered
      `renderLayerEntry` text.
    - **Property 11: Provenance_Model record completeness and traceability**
    - **Validates: Requirements 5.1, 5.2, 6.1**

  - [x]* 9.5 Write property test for the deep-study layer set
    - In `test/panel-deep-study.test.mjs`.
    - **Property 16: Deep-study mode controls exactly the rendered layer set**
    - **Validates: Requirements 6.3**

  - [x]* 9.6 Write property test for `whereVerified` links
    - In `test/panel-links.test.mjs`.
    - **Property 17: whereVerified renders as a safe link only when URL-shaped**
    - **Validates: Requirements 6.4**

  - [x]* 9.7 Write property test for credits records and alt text
    - In `test/credits-completeness.test.mjs`, with 0 to 20 generated images.
    - **Property 18: Credits_Model/Panel record completeness, traceability, and alt text**
    - **Validates: Requirements 7.1, 7.2, 7.3, 14.3**

  - [x]* 9.8 Write property test that data strings are never parsed as markup
    - In `test/panel-no-markup.test.mjs`. Cover both panels with strings containing `<`, `>`, `&`, quotes and a
      literal `<script>` substring.
    - **Property 29: No data string is ever interpreted as markup**
    - **Validates: Requirements 13.5**

  - [x]* 9.9 Write unit tests for the panels
    - In `test/panels-unit.test.mjs`. Cover the empty-state text, the "modern reading" marker, the offline
      asset message with the caption kept, the Petreius and Khunrath caption sentences, the heading and
      dialog accessible names, and focus movement on open and close.
    - _Requirements: 4.6, 6.5, 7.5, 7.6, 7.8, 14.1, 14.2, 14.8_

- [x] 10. Wire the panels into the page
  - [x] 10.1 Implement `src/provenance/mount.mjs`
    - Export `mountProvenance({ provenanceHost, creditsButton, tabletUrl, allowListUrl })`. It fetches the two
      same-origin JSON files, creates both panels, shows the empty prompt, and opens the Credits panel from
      the button with the button as `returnFocusEl`.
    - Return `{ provenancePanel, creditsPanel }` so `scroll-projector` can call `show()` on select and on the
      deep-study toggle. On a fetch failure, show the `OFFLINE_ASSET` ghost message in the host.
    - _Requirements: 6.7, 7.2, 7.4, 7.8_

  - [x] 10.2 Create `index.html` and `styles/provenance.css`
    - `index.html`: a minimal shell with a CSP `<meta>` (`default-src 'none'`; `script-src`, `style-src`,
      `img-src` and `connect-src` set to `'self'`; `base-uri 'none'`; `form-action 'none'`), a persistent
      "Credits" `<button>`, a `<section>` mount point for the Provenance panel, and a module script that calls
      `mountProvenance`. No external URL anywhere. If the file already exists by the time this runs, edit it
      instead of overwriting it.
    - `styles/provenance.css`: system serif stack only, visible focus rings, 44 by 44 px tap targets, body text
      at least 4.5:1 contrast, no horizontal scroll at 360 px, and `prefers-reduced-motion` disables any
      animation.
    - _Requirements: 7.4, 13.1, 13.2, 14.1, 14.5, 14.6, 14.7_

  - [x]* 10.3 Write security and offline scan tests
    - In `test/security-scan.test.mjs`. Scan the panel and model sources and `scripts/` for `innerHTML`,
      `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, secrets and network URL
      literals. Check `index.html` for the CSP directives and for any `http://`, `https://` or `//` resource
      URL.
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 15.9_

- [x] 11. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise. Confirm `node --test` finishes within 30 seconds
    and leaves the real `data/` and `assets/` files unchanged (Requirements 15.1, 15.10, 15.11).

- [x] 12. Close the unknown-layer and stray-sourceId gap
  - Tests first, in `test/validator-unknown-layer.test.mjs`: an unknown layer key (for example
    `layers.steeleSinger` with `steele-singer-1928`) is a Violation even with an allow-listed `sourceId`; a
    non-allow-listed or non-string `sourceId` / `sourceIds` anywhere in `data/tablet.json` is a Violation and is
    reported once; the CLI exits 2 with the Ghost_Error; the Write_Guard denies each write. Confirmed failing
    before the fix (8 of 11).
  - Fix in `scripts/checks/tablet-keys.mjs` (rules `tablet.layer-unknown` and `tablet.sourceId-unknown`),
    registered in `scripts/checks/index.mjs`. The Write_Guard picks it up through `runAllChecks`.
  - `node --test` and `node scripts/validate.mjs` are green.
  - _Requirements: 3.9, 3.10, 8.4, 10.3, 10.6_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP. Later optional test tasks reuse
  fixtures created by earlier ones (`repeat.mjs` in 2.3, `gen-tablet.mjs` in 4.10, `fake-dom.mjs` in 9.3), so
  skip them as a group, not one by one.
- The two hand-written parts of Tablet_Data are the `images[]` constant and the Note derivation rules in 2.1.
  Check them against `research/sources.md` before relying on them.
- Hook coverage is limited as described in Assumption 6 of the requirements: the PreToolUse guard only sees
  whole-file `write` calls. The full validator run inside `node --test` catches edits made other ways.
- Each task references the requirement clauses it satisfies. Property tests carry their property number from
  the design document.
- Checkpoints give the points at which the repo is fully green.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "2.1"] },
    { "id": 1, "tasks": ["2.2"] },
    { "id": 2, "tasks": ["2.3"] },
    { "id": 3, "tasks": ["2.4", "2.5", "2.6"] },
    { "id": 4, "tasks": ["3"] },
    { "id": 5, "tasks": ["4.1"] },
    { "id": 6, "tasks": ["4.2", "4.3", "4.4", "4.5"] },
    { "id": 7, "tasks": ["4.6"] },
    { "id": 8, "tasks": ["4.7", "4.8", "4.9", "4.10"] },
    { "id": 9, "tasks": ["4.11", "4.12", "4.13", "4.14", "4.15", "4.16", "4.17", "4.18", "4.19"] },
    { "id": 10, "tasks": ["5"] },
    { "id": 11, "tasks": ["6.1", "6.2"] },
    { "id": 12, "tasks": ["6.3"] },
    { "id": 13, "tasks": ["6.4", "6.5", "6.6", "6.7", "6.8", "6.9", "6.10"] },
    { "id": 14, "tasks": ["7"] },
    { "id": 15, "tasks": ["8.1", "8.2"] },
    { "id": 16, "tasks": ["8.3", "8.4", "8.5", "8.6", "8.7"] },
    { "id": 17, "tasks": ["9.1", "9.2"] },
    { "id": 18, "tasks": ["9.3", "10.1"] },
    { "id": 19, "tasks": ["9.4", "9.5", "9.6", "9.7", "9.8", "9.9", "10.2"] },
    { "id": 20, "tasks": ["10.3"] },
    { "id": 21, "tasks": ["11"] },
    { "id": 22, "tasks": ["12"] }
  ]
}
```
