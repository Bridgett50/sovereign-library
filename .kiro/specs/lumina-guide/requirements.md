# Requirements Document

## Introduction

LUMINA is the emerald ghost guide that lives in the projector of "The Sovereign Library: First Working
Shelf". For a passage the user has selected (1 through 15), LUMINA explains it in plain words, explores
possible meanings, compares layers or passages, and separates documented fact from speculation. Every
response opens with one theatrical, spooky line and then becomes clear and practical. LUMINA is a
deterministic, offline, pure-function module: it never calls a network, never uses an API key, and never
runs a real language model. This spec covers the LUMINA engine (`lumina.js`) and its panel UI, including
the About panel's mock-guide disclosure, the four ghost error responses, the Everyday-Seeker and
Deep-Study modes, and the data-grounding, accessibility, and rendering-security rules that apply to them.
The interface by which the projector (specified elsewhere) selects a passage or two comparison targets is
included only to the extent needed to define LUMINA's inputs; the projector's own selection, reveal,
enlarge, and layout behavior is out of scope.

### Reconciliation with the canonical code (applied during implementation)

The `provenance-rights` and `scroll-projector` specs were implemented first, so their code is canonical and
this spec adapts to it instead of the other way round:

- The engine is `src/lumina/lumina.mjs` and the panel is `src/lumina/lumina-panel.mjs` (not `assets/js/`).
  `src/lumina/boot.mjs` attaches the panel to `#lumina-mount` through `src/projector/lumina-bridge.mjs`.
- Tablet_Data is the real `data/tablet.json`: `passages` is an array; each passage has `layers`
  (`latin1541`, `newtonLatin`, `newtonEnglish`, `modern`, each `{ text, sourceId, locator }`), `plainSense`, and
  `notes[]` with `kind` of `Documented`, `Translation note` or `Interpretation`, plus `sourceIds`.
- Rights_Allowlist is the real `data/rights-allowlist.json` (`sources[]` with `id`, `what`, `rights`,
  `whereVerified`). A provenance id is allowed when it is the `id` of one of its `sources`.
- Mode is the mode-store value: `"deep"` or `"everyday"`. Anything else is Everyday_Seeker.
- Label text is `Documented`, `Translation note`, `Interpretation` (as in `product.md`). The Modern_Rendering
  label text is "Modern rendering (original to this project)"; our plain-sense summary is labelled
  "Plain sense (original to this project)" and counted as an Interpretation.
- The four ghost messages come from `src/shared/ghost-messages.mjs`, the single source of truth.
- Engine functions take an `options` object last: `{ mode, assetUnavailable }`.

### Assumptions made without user confirmation

- (Superseded by the reconciliation above: `data/tablet.json` now exists and is canonical.)
- "Offline asset" failure is modeled as the Projector/panel reporting an asset load failure to LUMINA_Engine
  (e.g., an image failed to load) rather than LUMINA_Engine performing its own asset fetch, since
  LUMINA_Engine itself makes no network or file-system calls.
- The Opening_Line is drawn from a small fixed, static list bundled with LUMINA_Engine (not randomly
  generated at runtime, to preserve determinism) and selected by a deterministic function of the request
  (e.g., passage number and action).
- "Deep-Study" full citations means the provenance id, witness name, and source reference already present
  in Tablet_Data for each layer; LUMINA_Engine does not format citations beyond what is recorded.

## Glossary

- **Truth_Note**: one of two featured Documented statements about passages 2 and 3 (Requirement 16).

- **LUMINA_Engine**: The pure ES module (`lumina.js`) that composes LUMINA's responses deterministically
  from Tablet_Data and Rights_Allowlist, with no DOM access, no network access, and no randomness.
- **LUMINA_Panel**: The UI component that invokes LUMINA_Engine, renders its Response objects (including
  the About panel disclosure) into the page, and announces them to assistive technology.
- **Projector**: The holographic-projector feature (specified elsewhere) that selects a Passage_Number or
  two comparison targets and requests an Action from LUMINA_Engine on the user's behalf.
- **Tablet_Data**: The data structure in `data/tablet.json`, generated from `research/sources.md`,
  containing one record per Passage with its Layers, provenance ids, Translation_Notes, and
  Interpretations.
- **Rights_Allowlist**: The data structure in `data/rights-allowlist.json` listing the provenance ids
  permitted to appear in the app.
- **Passage**: One of the 15 numbered sections of the Tabula Smaragdina.
- **Passage_Number**: An integer identifying a Passage, valid range 1 through 15.
- **Layer**: One witness text recorded for a Passage: Latin_Petreius, Latin_Newton, English_Newton, or
  Modern_Rendering.
- **Action**: A request LUMINA_Engine can fulfill: Explain, Explore, Compare, or Fact_Vs_Speculation.
- **Response**: The structured object LUMINA_Engine returns for an Action, made of an optional
  Opening_Line and zero or more Statements.
- **Statement**: One atomic piece of text within a Response, carrying exactly one Label.
- **Label**: The classification tag on a Statement: Documented, Translation_Note, or Interpretation.
- **Opening_Line**: The single theatrical, spooky sentence LUMINA_Engine places first in a non-error
  Response.
- **Mode**: The display mode requested of LUMINA_Engine: Everyday_Seeker (default) or Deep_Study.
- **Ghost_Error**: One of four fixed-text error Responses: Unknown_Passage_Error, Blocked_Source_Error,
  Empty_Compare_Error, or Offline_Asset_Error.

## Requirements

### Requirement 1: Deterministic, Offline Composition

**User Story:** As a user, I want LUMINA's responses generated entirely offline, so that I can trust no
network calls or hidden model are involved.

#### Acceptance Criteria

1. THE LUMINA_Engine SHALL compose every Response using only data present in Tablet_Data and
   Rights_Allowlist.
2. THE LUMINA_Engine SHALL execute without making any network request.
3. THE LUMINA_Engine SHALL execute without reading any environment variable or API key.
4. THE LUMINA_Engine SHALL derive every Response deterministically from its input arguments alone.
5. WHEN LUMINA_Engine is called twice with identical arguments, THE LUMINA_Engine SHALL return two
   deep-equal Response objects.

### Requirement 2: Explain Action

**User Story:** As an everyday seeker, I want LUMINA to explain a selected passage in plain words, so that
I can understand it without scholarly background.

#### Acceptance Criteria

1. WHEN LUMINA_Engine receives an Explain Action for a valid Passage_Number, THE LUMINA_Engine SHALL
   return a Response containing an Opening_Line followed by a Statement labelled Documented that is
   derived from the Passage's Modern_Rendering Layer.
2. WHERE Mode is Everyday_Seeker, THE LUMINA_Engine SHALL omit Latin_Petreius and Latin_Newton Layer text
   from an Explain Response.
3. WHERE Mode is Deep_Study, THE LUMINA_Engine SHALL include the Latin_Petreius and Latin_Newton Layer
   text as Statements labelled Documented in an Explain Response.

### Requirement 3: Explore Meanings Action

**User Story:** As a user, I want to explore possible meanings of a passage, so that I can consider
interpretations without mistaking them for fact.

#### Acceptance Criteria

1. WHEN LUMINA_Engine receives an Explore Action for a valid Passage_Number, THE LUMINA_Engine SHALL
   return a Response containing one Statement labelled Interpretation for each interpretation recorded for
   the Passage in Tablet_Data.
2. IF a Passage has zero interpretations recorded in Tablet_Data, THEN THE LUMINA_Engine SHALL return a
   Response containing a single Statement labelled Documented stating that no interpretations are recorded
   for that Passage.

### Requirement 4: Compare Action

**User Story:** As a deep-study user, I want to compare two layers or two passages, so that I can see
documented differences and translation notes side by side.

#### Acceptance Criteria

1. WHEN LUMINA_Engine receives a Compare Action naming two valid Layers of a single Passage_Number, THE
   LUMINA_Engine SHALL return a Response containing the text of both named Layers as Statements labelled
   Documented and every Translation_Note recorded for that Passage in Tablet_Data as Statements labelled
   Translation_Note.
2. WHEN LUMINA_Engine receives a Compare Action naming two valid Passage_Numbers, THE LUMINA_Engine SHALL
   return a Response containing the Modern_Rendering Statement labelled Documented for each of the two
   named Passages.
3. IF LUMINA_Engine receives a Compare Action naming fewer than two comparison targets, THEN THE
   LUMINA_Engine SHALL return the Empty_Compare_Error Response.

### Requirement 5: Fact vs Speculation Action

**User Story:** As a user, I want a clear fact-vs-speculation breakdown for a passage, so that I can see at
a glance what is documented and what is interpretation.

#### Acceptance Criteria

1. WHEN LUMINA_Engine receives a Fact_Vs_Speculation Action for a valid Passage_Number, THE LUMINA_Engine
   SHALL return a Response grouping its Statements under three labelled sections: Documented,
   Translation_Note, and Interpretation.
2. IF a section has no Statements for the Passage, THEN THE LUMINA_Engine SHALL render that section with
   an explicit "none recorded" Statement rather than omitting the section.

### Requirement 6: Visible Labelling

**User Story:** As a user, I want every statement LUMINA makes to show its evidentiary status, so that I
never mistake speculation for fact.

#### Acceptance Criteria

1. THE LUMINA_Engine SHALL attach exactly one Label to every Statement in every Response.
2. THE LUMINA_Panel SHALL render each Statement's Label as visible text adjacent to the Statement.
3. THE LUMINA_Panel SHALL render each Label using a text indicator that remains legible without colour
   perception.
4. IF a candidate Statement's source field in Tablet_Data lacks a recognized Label, THEN THE LUMINA_Engine
   SHALL exclude that candidate Statement from the Response.

### Requirement 7: Grounding in Allow-Listed Data

**User Story:** As the project owner, I want LUMINA to use only allow-listed, sourced facts, so that the
app never fabricates history.

#### Acceptance Criteria

1. THE LUMINA_Engine SHALL compose Documented and Translation_Note Statements only from fields present in
   Tablet_Data.
2. THE LUMINA_Engine SHALL compose Interpretation Statements only from the interpretations recorded in
   Tablet_Data.
3. THE LUMINA_Engine SHALL attribute every Documented Statement to a provenance id that is present in
   Rights_Allowlist.
4. IF a Passage's provenance id for a requested Layer is absent from Rights_Allowlist, THEN THE
   LUMINA_Engine SHALL return the Blocked_Source_Error Response instead of the requested Action's Response.
5. THE LUMINA_Engine SHALL label a Statement derived from the Modern_Rendering Layer with the text "Modern
   rendering (original to this project)".
6. THE LUMINA_Engine SHALL present English_Newton and Latin_Newton Layer text exactly as recorded in
   Tablet_Data, without altering wording.
7. THE LUMINA_Engine SHALL exclude Hortulanus commentary text from every Response.
8. THE LUMINA_Engine SHALL confine every Statement about LUMINA itself to a description of LUMINA as a
   deterministic, data-driven guide.

### Requirement 8: Ghost Errors

**User Story:** As a user, I want kind, funny, in-voice error messages, so that mistakes feel like part of
the experience rather than a broken app.

#### Acceptance Criteria

1. WHEN LUMINA_Engine receives an Action naming a Passage_Number outside the range 1 through 15, THE
   LUMINA_Engine SHALL return the Unknown_Passage_Error Response, whose sole Statement is the exact text
   "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15."
2. IF a Passage's provenance id for a requested Layer is absent from Rights_Allowlist, THEN THE
   LUMINA_Engine SHALL return the Blocked_Source_Error Response, whose sole Statement is the exact text
   "I'm a ghost, not a pirate. That source isn't on the allow-list."
3. IF a Compare Action names fewer than two comparison targets, THEN THE LUMINA_Engine SHALL return the
   Empty_Compare_Error Response, whose sole Statement is the exact text "Comparing a scroll to nothing is
   very zen, but pick two passages first."
4. IF LUMINA_Engine's caller reports that an asset referenced by Tablet_Data failed to load, THEN THE
   LUMINA_Engine SHALL return the Offline_Asset_Error Response, whose sole Statement is the exact text "The
   candle flickered and a page didn't load. Refresh and I'll relight it."
5. THE LUMINA_Engine SHALL mark every Ghost_Error Response with a type field that distinguishes it from an
   Explain, Explore, Compare, or Fact_Vs_Speculation Response.

### Requirement 9: Opening Line and Tone

**User Story:** As a user, I want LUMINA to open with one spooky line and then be practical, so that the
experience matches the Kiroween tone without becoming tiresome.

#### Acceptance Criteria

1. WHEN LUMINA_Engine returns a Response for an Explain, Explore, Compare, or Fact_Vs_Speculation Action,
   THE LUMINA_Engine SHALL include exactly one Opening_Line as the first element of that Response.
2. THE LUMINA_Engine SHALL select each Opening_Line from a fixed list bundled with LUMINA_Engine, using a
   selection rule based only on the request's arguments.
3. THE LUMINA_Engine SHALL exclude an Opening_Line from a Ghost_Error Response.

### Requirement 10: Modes

**User Story:** As a user, I want to toggle between everyday and deep-study modes, so that I can control
the amount of scholarly detail LUMINA shows me.

#### Acceptance Criteria

1. WHERE Mode is Everyday_Seeker, THE LUMINA_Engine SHALL present Statements in plain language without
   Latin_Petreius or Latin_Newton Layer text.
2. WHERE Mode is Deep_Study, THE LUMINA_Engine SHALL include Latin_Petreius and Latin_Newton Layer text,
   Translation_Note Statements, and each Statement's recorded provenance citation in its Response.
3. IF Mode is absent or unrecognized, THEN THE LUMINA_Engine SHALL default to Everyday_Seeker Mode.

### Requirement 11: About Panel Disclosure

**User Story:** As a user, I want the About panel to disclose that LUMINA is a mock guide, so that I am not
misled about AI involvement.

#### Acceptance Criteria

1. THE LUMINA_Panel SHALL display, in its About panel, a Statement disclosing that LUMINA composes
   responses deterministically from local data, with no network connection and no real language model.
2. THE LUMINA_Panel SHALL display the About panel disclosure without requiring the user to select a
   Passage first.

### Requirement 12: Module Purity and Testability

**User Story:** As a developer, I want LUMINA_Engine to be a pure, dependency-free module, so that its
behavior is simple to test and verify.

#### Acceptance Criteria

1. THE LUMINA_Engine SHALL export its functions from a single ES module file that contains no DOM API
   calls.
2. THE LUMINA_Engine SHALL execute without importing any third-party package.
3. THE LUMINA_Engine SHALL return its Response as the value of a function call, without performing a file
   write.

### Requirement 13: Accessibility

**User Story:** As a user relying on assistive technology or a reduced-motion preference, I want LUMINA's
panel to be fully operable and perceivable, so that I am not excluded from the experience.

#### Acceptance Criteria

1. THE LUMINA_Panel SHALL announce a new Response inside an aria-live region.
2. THE LUMINA_Panel SHALL make every control that triggers an Action operable using the keyboard alone.
3. THE LUMINA_Panel SHALL render a visible focus indicator on every keyboard-focusable control it provides.
4. WHERE the user's operating system signals a reduced-motion preference, THE LUMINA_Panel SHALL omit
   decorative motion from its Response rendering.
5. THE LUMINA_Panel SHALL render the body text of a Response with a contrast ratio against its background
   of at least 4.5 to 1.

### Requirement 14: Rendering Security

**User Story:** As the project owner, I want LUMINA's panel rendering to be safe by construction, so that
the app cannot be used to inject untrusted content.

#### Acceptance Criteria

1. THE LUMINA_Panel SHALL render Response text using text-only DOM APIs rather than innerHTML.
2. THE LUMINA_Panel SHALL execute without issuing any third-party network request.
3. THE LUMINA_Panel SHALL operate under the page's strict Content-Security-Policy meta tag without
   requiring a relaxed directive.

### Requirement 15: Projector Integration Interface

**User Story:** As the projector feature's developer, I want a well-defined interface for requesting LUMINA
responses about a selected or compared passage, so that the projector and LUMINA modules can be developed
independently.

#### Acceptance Criteria

1. THE LUMINA_Engine SHALL accept a Passage_Number selected by the Projector as the target of an Explain,
   Explore, or Fact_Vs_Speculation Action.
2. THE LUMINA_Engine SHALL accept two Passage_Numbers or two Layer identifiers supplied by the Projector as
   the comparison targets of a Compare Action.
3. THE LUMINA_Engine SHALL return a Response as a plain JavaScript object rather than writing to the DOM.

### Requirement 16: Featured Truth Notes

**User Story:** As a visitor, I want LUMINA to point out two well-known misunderstandings the sources settle,
so that I leave knowing something true and can see exactly where it comes from.

#### Acceptance Criteria

1. WHEN passage 3 is selected, THE LUMINA_Panel SHALL feature a Truth_Note labelled Documented stating that
   both Latin witnesses read "meditatione" ("by meditation") while Newton's English says "by the mediation of
   one", that Newton's Latin adds "et consilio", and that whether Newton read a source that said "mediatione"
   is not documented.
2. WHEN passage 2 is selected, THE LUMINA_Panel SHALL feature a Truth_Note labelled Documented stating that
   the popular phrase "As above, so below" occurs in neither witness and that the text says what is below is
   like what is above.
3. THE LUMINA_Engine SHALL give each Truth_Note its source ids (`petreius-1541`, `newton-keynes-28`) and quote
   evidence lines that are exact substrings of the passage's layer text, with each layer's locator; Latin
   evidence lines SHALL appear in Deep_Study Mode only.
4. THE LUMINA_Engine SHALL build a Truth_Note only when the note it summarises (`p2-doc-9`, `p3-tn-2`) exists
   in Tablet_Data and its source ids are in Rights_Allowlist.
5. THE LUMINA_Engine SHALL place each Truth_Note first in the Documented section of a Fact_Vs_Speculation
   Response, once, and the passage-3 note SHALL also carry the visible tag "Also a translation note" because
   Tablet_Data records it with kind `Translation note`.
6. WHILE no passage is selected, THE LUMINA_Panel SHALL offer a button for each passage that has a
   Truth_Note, which selects and reveals that passage.

### Requirement 17: One Path for Everyday Seekers

**User Story:** As an everyday seeker, I want one obvious path, so that I am never asked to choose between
modes or tools before I understand a passage.

#### Acceptance Criteria

1. WHEN a passage is selected, THE LUMINA_Panel SHALL explain it at once, without any further click.
2. THE LUMINA_Panel SHALL offer Explore meanings, Fact vs speculation and Compare as optional follow-ups
   from the same panel, and SHALL return to Explain when a different passage is selected.
3. THE Sovereign_Library SHALL offer Deep_Study as a single toggle (the projector's existing control); the
   LUMINA_Panel SHALL follow it without its own mode control.
4. WHEN a passage row is selected on the scroll, THE row SHALL offer an "Ask LUMINA" button that moves
   the guide into view and focus to her name.
