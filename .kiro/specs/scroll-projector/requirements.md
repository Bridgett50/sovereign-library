# Requirements Document

## Introduction

This feature resurrects the Emerald Tablet (Tabula Smaragdina) as a single working artifact inside
"The Sovereign Library: First Working Shelf": a parchment Scroll that unrolls to reveal all 15 passages
in three aligned layers, and a holographic Projector that lets a visitor select, reveal, enlarge, examine
and compare that content. This spec owns three things: the data file generated from
`research/sources.md`, the Scroll's cinematic resurrection, and the Projector's interactions and state
logic. It explicitly does not own LUMINA's response composition (sibling spec `lumina-guide`) or the
rights-allow-list validator script and its data file (sibling spec `provenance-rights`); it reserves
extension points for both.

### Assumptions (stated per instruction to proceed without further clarifying questions)

1. `data/tablet.json` is a static, checked-in file. A Node script (`scripts/build-data.mjs`, the canonical
   builder shared with `provenance-rights`),
   referred to below as the Data_Builder, regenerates it deterministically from `research/sources.md`
   during development; the deployed static site only ever reads the committed JSON file, so no build
   step is required to run or serve the site.
2. The three primary layers shown by default are exactly the three named in the product brief: the
   Latin text as printed in 1541 (petreius-1541), Newton's English translation (newton-keynes-28), and
   the Modern rendering (original-2026). Newton's Latin copy (also newton-keynes-28, f. 6r) is additional
   data used only inside Deep-study mode, for the Latin-witness comparison and as the documented basis
   for the Translation_Note entries; it is not one of the three Compare-able primary layers.
3. The petreius-1541 page image is a single continuous block of prose with no printed passage breaks
   (verified by inspecting the image). Per-passage Source_Region data is therefore an approximate,
   manually authored bounding box per passage (expressed as percentages of the image dimensions), not a
   precise OCR-derived region. The Examine view labels this region as approximate.
4. "Enlarge" is an in-app zoom control with a small set of discrete steps, not reliance on browser
   native zoom, so focus handling and reduced-motion behavior stay inside this spec's control.
5. The visitor's Everyday/Deep-study mode choice is a persisted per-device preference (e.g. via
   `localStorage`) and defaults to Everyday_Mode on first visit, per the product steering document.
6. The LUMINA guide panel's content and response composition are out of scope for this spec. This spec
   renders a reserved container element and emits Projector_State change events; the sibling
   `lumina-guide` spec is responsible for everything rendered inside that container and for any ghost
   error copy.
7. `scripts/validate.mjs` and `data/rights-allowlist.json` are out of scope for this spec (owned by the
   sibling `provenance-rights` spec). This spec's own test suite independently checks that every
   Rights_Allowlist_Id referenced in `data/tablet.json` is one of the four ids named in the
   `rights-allowlist` steering document, as a local safety net until that sibling spec lands.
8. The khunrath-1609 engraving is used only as decorative/context imagery (per the rights-allow-list),
   not tied to a specific passage; its credit and rights status are shown in a Credits panel rather than
   per-passage.

## Glossary

- **Sovereign_Library**: the static web application implementing "The Sovereign Library: First Working
  Shelf" (exact product name; not to be renamed).
- **Tablet_Data**: the content of `data/tablet.json`.
- **Data_Builder**: the Node script that generates Tablet_Data from `research/sources.md`.
- **Passage**: one of the 15 numbered (1-15) segments of the Emerald Tablet text, as divided in
  `research/sources.md`.
- **Latin_Layer**: a Passage's Latin text as printed in petreius-1541.
- **English_Layer**: a Passage's English text from Newton's translation, newton-keynes-28.
- **Modern_Layer**: a Passage's modern rendering, original-2026, labelled "Modern rendering (original to
  this project)".
- **Deep_Study_Latin_Witness**: a Passage's Latin text from Newton's own Latin copy, newton-keynes-28
  f. 6r, shown only while Deep_Study_Mode is active.
- **Provenance**: a record of Rights_Allowlist_Id, citation location (e.g. page or folio), and rights
  status attached to a Layer, a Deep_Study_Latin_Witness, or an image.
- **Rights_Allowlist_Id**: one of the four approved source identifiers: petreius-1541, newton-keynes-28,
  khunrath-1609, original-2026.
- **Translation_Note**: a documented textual difference between witnesses, attached to a Passage number,
  labelled "Translation note".
- **Interpretation**: a tablet-level possible meaning, labelled "Interpretation", never stated as fact.
- **Scroll**: the visual parchment object presenting all 15 Passages in aligned Layer columns.
- **Projector**: the interactive holographic control surface layered over the Scroll.
- **Projector_State**: the DOM-free ES module holding the current selection, reveal, zoom and compare
  state.
- **Select_Action**: a request to set the selected Passage to a given number.
- **Reveal_Action**: a request to show the selected Passage in the projected hologram view.
- **Enlarge_Action**: a request to change the Zoom_Level of the revealed Passage.
- **Zoom_Level**: one of a bounded, ordered set of discrete display-scale steps.
- **Examine_Action**: a request to show a Passage's Layers, Provenance, Translation_Note entries,
  Interpretation entries, and Source_Region together.
- **Source_Region**: an approximate bounding box describing where a Passage sits on the petreius-1541
  page image.
- **Compare_Action**: a request to view two Compare_Targets side by side.
- **Compare_Targets**: either two Layers of one Passage (Compare_Layers mode) or one Layer across two
  Passages (Compare_Passages mode).
- **Everyday_Mode**: the default display mode showing the three primary Layers without
  Deep_Study_Latin_Witness or full citation detail.
- **Deep_Study_Mode**: the toggled display mode adding Deep_Study_Latin_Witness, Translation_Note
  entries, and full Provenance citations.
- **Reduced_Motion_Preference**: the visitor's operating-system or browser `prefers-reduced-motion`
  setting.
- **LUMINA_Extension_Point**: the reserved container element and Projector_State event feed that the
  sibling `lumina-guide` spec attaches its panel to.
- **Test_Suite**: the project's `node --test` test files covering this spec's scope.

## Requirements

### Requirement 1: Tablet Data Generation

**User Story:** As a developer, I want the 15 passages and their layers built into one data file from
the research sources, so that the Scroll and Projector render authentic, attributed content without
hand-duplicating text.

#### Acceptance Criteria

1. THE Data_Builder SHALL generate `data/tablet.json` containing exactly 15 Passage entries numbered 1
   through 15.
2. FOR ALL Passage entries, THE Data_Builder SHALL populate a Latin_Layer, an English_Layer, a
   Modern_Layer, and a Deep_Study_Latin_Witness field from `research/sources.md`.
3. FOR ALL Latin_Layer, English_Layer, Modern_Layer, and Deep_Study_Latin_Witness fields, THE
   Data_Builder SHALL attach a Provenance object whose Rights_Allowlist_Id is petreius-1541 or
   newton-keynes-28 or original-2026, matching the source of that field.
4. THE Data_Builder SHALL record each of the 9 documented Translation_Note entries from
   `research/sources.md` against the Passage number each entry describes.
5. THE Data_Builder SHALL record the 3 tablet-level Interpretation entries from `research/sources.md`,
   each labelled "Interpretation", with the psychological/contemplative entry additionally labelled as a
   modern reading.
6. FOR ALL Passage entries, THE Data_Builder SHALL include a Source_Region describing the approximate
   location of the Passage on the petreius-1541 page image.
7. THE Data_Builder SHALL set the display label of every Passage's Modern_Layer to exactly "Modern
   rendering (original to this project)".
8. IF a required field for a Passage is missing from `research/sources.md`, THEN THE Data_Builder SHALL
   stop and report a descriptive error, without writing `data/tablet.json`.
9. WHEN the Data_Builder runs more than once against an unchanged `research/sources.md`, THE Data_Builder
   SHALL produce byte-identical `data/tablet.json` output.

### Requirement 2: Data Integrity and Allow-list Test Coverage

**User Story:** As a developer, I want automated tests over `data/tablet.json`, so that regressions in
passage content or source attribution are caught before deploy.

#### Acceptance Criteria

1. THE Test_Suite SHALL verify that `data/tablet.json` contains exactly 15 Passage entries.
2. FOR ALL Passage entries, THE Test_Suite SHALL verify that Latin_Layer, English_Layer, Modern_Layer,
   and Deep_Study_Latin_Witness are non-empty strings.
3. FOR ALL Provenance objects in `data/tablet.json`, THE Test_Suite SHALL verify that the
   Rights_Allowlist_Id is a member of the set {petreius-1541, newton-keynes-28, khunrath-1609,
   original-2026}.
4. FOR ALL Layer and Deep_Study_Latin_Witness text values in `data/tablet.json`, THE Test_Suite SHALL
   verify that the text value appears verbatim within `research/sources.md`.
5. THE Test_Suite SHALL verify that every Translation_Note entry in `data/tablet.json` references a
   Passage number between 1 and 15.
6. THE Test_Suite SHALL verify that every Interpretation entry in `data/tablet.json` carries the label
   "Interpretation".
7. THE Test_Suite SHALL run using Node's built-in test runner with zero external dependencies.

### Requirement 3: Cinematic Scroll Resurrection

**User Story:** As a visitor, I want the Emerald Tablet to unroll like a holographic ancient scroll the
moment the page loads, so that the resurrection feels real rather than decorative.

#### Acceptance Criteria

1. WHEN `index.html` finishes loading, THE Scroll SHALL play an unrolling animation that reveals the
   parchment surface.
2. THE Sovereign_Library SHALL present a cinematic ancient-library backdrop using gold and emerald light
   accents behind the Scroll.
3. THE Sovereign_Library SHALL reach an interactive state, with the Scroll visible and at least one
   Passage selectable, within 10 seconds of `index.html` load on a typical broadband connection.
4. THE Scroll SHALL display all 15 Passages with the Latin_Layer, English_Layer, and Modern_Layer aligned
   in three columns per Passage.
5. WHILE Reduced_Motion_Preference is enabled, THE Scroll SHALL render in its fully unrolled state and
   SHALL skip the unrolling animation.
6. THE Sovereign_Library SHALL render all typography using system serif font stacks only, without loading
   an external font file.

### Requirement 4: Passage Selection

**User Story:** As a visitor, I want to pick any of the 15 passages, so that I can direct the projector
at the part of the tablet I am curious about.

#### Acceptance Criteria

1. WHEN a Select_Action names a Passage number between 1 and 15, THE Projector_State SHALL set the
   selected Passage to that number.
2. IF a Select_Action names a Passage number outside the range 1 to 15, THEN THE Projector_State SHALL
   reject the Select_Action and retain the previously selected Passage.
3. THE Projector_State SHALL expose the currently selected Passage number to subscribers, including the
   LUMINA_Extension_Point.
4. WHEN no Select_Action has occurred since Projector_State was created, THE Projector_State SHALL report
   no Passage as selected.

### Requirement 5: Hologram Reveal

**User Story:** As a visitor, I want to reveal a selected passage as a glowing hologram, so that I can
read it the way the projector would project it.

#### Acceptance Criteria

1. IF a Reveal_Action is requested while no Passage is selected, THEN THE Projector_State SHALL reject
   the Reveal_Action and leave the reveal state unchanged.
2. WHEN a Reveal_Action is requested while a Passage is selected, THE Projector_State SHALL set the
   reveal state to active for that Passage.
3. WHEN the reveal state is active, THE Projector SHALL display the selected Passage's Latin_Layer,
   English_Layer, and Modern_Layer in a projected hologram view styled with gold/emerald light.
4. WHEN the selected Passage changes while the reveal state is active, THE Projector SHALL update the
   hologram view to the newly selected Passage.

### Requirement 6: Enlarge and Zoom

**User Story:** As a visitor with low vision or a small phone screen, I want to enlarge a revealed
passage, so that I can read it comfortably.

#### Acceptance Criteria

1. WHILE the reveal state is active, THE Projector SHALL offer an Enlarge_Action control spanning at
   least 3 discrete Zoom_Level steps.
2. WHEN an Enlarge_Action requests a larger Zoom_Level, THE Projector_State SHALL advance the Zoom_Level
   by one step, without exceeding the maximum defined step.
3. WHEN an Enlarge_Action requests a smaller Zoom_Level, THE Projector_State SHALL reduce the Zoom_Level
   by one step, without going below the minimum defined step.
4. WHEN the selected Passage changes, THE Projector_State SHALL reset the Zoom_Level to the default step.

### Requirement 7: Examine — Layers, Provenance, Notes and Source Region

**User Story:** As a researcher, I want to examine a passage in full detail, so that I can see where its
words come from and what the sources disagree about.

#### Acceptance Criteria

1. WHEN an Examine_Action is requested for the selected Passage, THE Projector SHALL display that
   Passage's Latin_Layer, English_Layer, and Modern_Layer together with each Layer's Provenance.
2. FOR ALL Translation_Note entries attached to the selected Passage, THE Projector SHALL display each
   note labelled "Translation note".
3. THE Projector SHALL display the selected Passage's Source_Region overlaid on the petreius-1541 page
   image, labelled as approximate.
4. FOR ALL images displayed during an Examine_Action, THE Projector SHALL display that image's credit
   text and rights status alongside the image.
5. WHERE the selected Passage has an associated Interpretation entry, THE Projector SHALL display the
   entry labelled "Interpretation".

### Requirement 8: Compare

**User Story:** As a visitor who wants to see the differences between translations or passages, I want to
place two things side by side, so that I can compare them directly.

#### Acceptance Criteria

1. WHEN a Compare_Action names two Layers of the same Passage, THE Projector_State SHALL enter
   Compare_Layers mode and record both named Layers as Compare_Targets.
2. WHEN a Compare_Action names one Layer type across two Passage numbers, THE Projector_State SHALL enter
   Compare_Passages mode and record both named Passages as Compare_Targets.
3. IF a Compare_Action names fewer than two Compare_Targets, THEN THE Projector_State SHALL reject the
   Compare_Action and report an incomplete-comparison status to subscribers, including the
   LUMINA_Extension_Point.
4. FOR ALL valid Compare_Action requests, THE Projector_State SHALL record the same pair of
   Compare_Targets regardless of the order in which the two targets were named (comparison symmetry).
5. WHEN a Compare_Action succeeds, THE Projector SHALL display both Compare_Targets side by side with
   each target's Provenance visible.

### Requirement 9: Everyday and Deep-Study Modes

**User Story:** As an everyday seeker, I want a plain-language default view, and as a researcher, I want
full Latin and citation detail on demand, so that the app serves both audiences from one tablet.

#### Acceptance Criteria

1. WHEN the Sovereign_Library loads on a device with no stored mode preference, THE Sovereign_Library
   SHALL set the display mode to Everyday_Mode.
2. WHILE Everyday_Mode is active, THE Projector SHALL display the Latin_Layer, English_Layer, and
   Modern_Layer without the Deep_Study_Latin_Witness.
3. WHEN a visitor toggles to Deep_Study_Mode, THE Projector SHALL display the Deep_Study_Latin_Witness
   alongside the Latin_Layer for the selected Passage.
4. WHILE Deep_Study_Mode is active, THE Projector SHALL display full Provenance citations and all
   Translation_Note entries for the selected Passage.
5. THE Sovereign_Library SHALL persist the visitor's chosen display mode on the visitor's device and
   SHALL apply it on the next page load on that device.

### Requirement 10: Accessibility

**User Story:** As a visitor using a keyboard or a screen reader, I want full access to the scroll and
projector, so that the experience does not depend on a mouse or on sight.

#### Acceptance Criteria

1. THE Sovereign_Library SHALL make every Select_Action, Reveal_Action, Enlarge_Action, Examine_Action,
   and Compare_Action control reachable and operable using the keyboard alone.
2. WHEN a control receives keyboard focus, THE Sovereign_Library SHALL display a visible focus ring on
   that control.
3. THE Sovereign_Library SHALL provide a screen-reader label for every interactive Projector control and
   every Passage selector.
4. WHILE Reduced_Motion_Preference is enabled, THE Sovereign_Library SHALL disable non-essential motion
   effects across the Scroll and Projector.
5. THE Sovereign_Library SHALL maintain a contrast ratio of at least 4.5:1 between body text and its
   background for every Layer and label.

### Requirement 11: Mobile and Desktop Layout

**User Story:** As a visitor on a phone, I want the scroll and projector to work as well as on a desktop,
so that I am not forced to use a particular device.

#### Acceptance Criteria

1. THE Sovereign_Library SHALL render the Scroll and Projector controls usably across viewport widths
   from 320 CSS pixels up to desktop widths.
2. WHILE the viewport width is below a defined breakpoint, THE Projector SHALL present the three-column
   Layer view as a stacked single-column view.
3. THE Sovereign_Library SHALL size every interactive control to at least 44 by 44 CSS pixels on touch
   viewports.

### Requirement 12: Security and Trust Boundaries

**User Story:** As the site owner, I want the static site to run safely with no external dependencies, so
that visitors and the demo stay trustworthy.

#### Acceptance Criteria

1. THE Sovereign_Library SHALL declare a strict Content-Security-Policy meta tag in `index.html` that
   restricts script, style, font, and connect sources to the site's own origin.
2. THE Sovereign_Library SHALL load and execute only statically authored ES module script files
   referenced by `index.html`.
3. WHEN the Sovereign_Library inserts Passage text into the DOM, THE Sovereign_Library SHALL escape that
   text rather than assign it through `innerHTML`.
4. THE Sovereign_Library SHALL request every asset from the site's own origin.
5. THE Sovereign_Library SHALL run when served by a plain static file server such as
   `python3 -m http.server`, without a separate build step.

### Requirement 13: Extension Points for Sibling Specs

**User Story:** As a developer integrating the LUMINA guide and the rights validator, I want clear seams
in the Scroll and Projector, so that the sibling specs attach without reworking this one.

#### Acceptance Criteria

1. THE Sovereign_Library SHALL reserve a LUMINA_Extension_Point container element in the Projector view
   for the sibling `lumina-guide` spec to render its panel into.
2. WHEN Projector_State changes due to a Select_Action, Reveal_Action, Enlarge_Action, Examine_Action, or
   Compare_Action, THE Projector_State SHALL emit a state-change event that the LUMINA_Extension_Point can
   subscribe to.
3. THE Data_Builder SHALL reference Rights_Allowlist_Id values using the identifiers defined in the
   `rights-allowlist` steering document, without defining a competing allow-list format.
4. WHERE the sibling `provenance-rights` spec later provides `scripts/validate.mjs` and
   `data/rights-allowlist.json`, THE Data_Builder SHALL remain compatible with Rights_Allowlist_Id values
   sourced from that file.

### Requirement 14: Projector State Module Testability

**User Story:** As a developer, I want the projector's state logic separated from the DOM, so that I can
test select/reveal/enlarge/compare behavior directly with `node --test`.

#### Acceptance Criteria

1. THE Projector_State SHALL be implemented as an ES module that makes no reference to the global
   `document` or `window` objects.
2. FOR ALL sequences of Select_Action, Reveal_Action, Enlarge_Action, and Compare_Action calls, THE
   Test_Suite SHALL verify the resulting Projector_State fields using `node --test` without a browser
   environment.
3. THE Test_Suite SHALL verify that Select_Action accepts only Passage numbers in the range 1 to 15.
4. FOR ALL valid Compare_Action request pairs, THE Test_Suite SHALL verify that Projector_State records
   the same Compare_Targets regardless of selection order.

### Requirement 15: Source Credits Panel

**User Story:** As a visitor, I want to see where every image and text comes from in one place, so that I
can trust what I am reading.

#### Acceptance Criteria

1. THE Sovereign_Library SHALL provide a Credits panel listing every Rights_Allowlist_Id referenced in
   `data/tablet.json` together with its Provenance citation and rights status.
2. THE Credits panel SHALL display the khunrath-1609 engraving's credit text and rights status, even
   though that image is not tied to a specific Passage.
3. THE Sovereign_Library SHALL make the Credits panel reachable using the keyboard from any Projector
   view.
