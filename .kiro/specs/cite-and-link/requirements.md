# Requirements Document

## Introduction

"The Sovereign Library: First Working Shelf" lets a reader select one of 15 passages of the Emerald Tablet. This feature makes a passage shareable and citable. A deep link such as `#passage-7` opens the library on that passage, and a Copy link button copies the absolute URL. A Citation block in the provenance panel gives a Chicago or MLA citation of every layer of the selected passage, ready to copy. Everything is deterministic, offline and built only from `data/tablet.json`, `data/rights-allowlist.json`, fixed template tokens, a closed list of source constants and the passage deep link. Layout, selection and reveal behavior belong to the existing projector spec. This spec only adds the hash, the link and the citations.

## Glossary

- **Library**: The static web app in `index.html` and `src/`.
- **Deep_Link_Module**: The pure module `src/projector/deep-link.mjs` (`parsePassageHash`, `formatDeepLink`). It has no DOM, no network and no mutation.
- **Parse_Result**: The value returned by `parsePassageHash`: `{kind:'passage', n}` for a Valid_Hash, `{kind:'invalid'}` for a non-empty hash or non-string input that is not a Valid_Hash, and `{kind:'none'}` for an empty hash (`""` or `"#"`).
- **Hash_Controller**: The browser-side code that reads and writes `location.hash` and calls the Projector.
- **Projector**: The existing state logic and view that provide `select(n)` and `reveal()`.
- **Valid_Hash**: A hash of the form `#passage-N`, where N is an integer from 1 to 15 written without a leading zero, plus sign, sign, whitespace or trailing characters.
- **Ghost_Message**: `UNKNOWN_PASSAGE` exported by `src/shared/ghost-messages.mjs`.
- **Citation_Model**: The pure module `src/provenance/citation-model.mjs`. It builds citation text from passage data, the allow-list and a style.
- **Citation_Panel**: The citation UI inside the provenance panel.
- **Layer**: One of the four entries in `passage.layers`: `latin1541`, `newtonEnglish`, `newtonLatin`, `modern`. Each has `sourceId` and `locator`.
- **Style**: `chicago` or `mla`.
- **Status_Line**: A polite live region (`role="status"`, `aria-live="polite"`) that shows short messages.
- **Source_Field**: A value taken from `data/rights-allowlist.json` (the `what`, `rights` and `whereVerified` strings of an allow-list entry) or a layer `locator` in `data/tablet.json`.
- **Project_Field**: The project title "The Sovereign Library: First Working Shelf", the owner "Loving Grace Technologies" and the year 2026, taken from the product steering (`.kiro/steering/product.md`) and the allow-list entry `original-2026`.
- **Template_Token**: A fixed literal in a citation template: punctuation, style-specific ordering, the words "in", "p.", "f.", "ed.", "English translation", "Latin copy", "normalized text", "accessed [date]", and the layer labels.
- **Source_Constant**: One string of a closed list, each occurring verbatim in `research/sources.md`: "Nuremberg", "Johannes Petreius", "1541", "De Alchemia", "Tabula Smaragdina", "Keynes MS 28", "King's College Library, Cambridge" (straight apostrophe), "The Chymistry of Isaac Newton", "William R. Newman", "Indiana University", "2010". The list is exported by the Citation_Model as `SOURCE_CONSTANTS`. A phrase that occurs in `research/sources.md` but not in this list is not a Source_Constant.

## Requirements

### Requirement 1: Open a passage from a deep link

**User Story:** As a reader, I want a shared link to open on a specific passage, so that I can send someone straight to it.

#### Acceptance Criteria

1. WHEN the Library loads with a Valid_Hash, THE Hash_Controller SHALL call `select(N)` and then `reveal()` on the Projector.
2. WHEN the `hashchange` or `popstate` event fires with a Valid_Hash, THE Hash_Controller SHALL call `select(N)` and then `reveal()` on the Projector without writing the hash again.
3. WHEN the Library loads or the hash changes and `parsePassageHash` returns `{kind:'none'}`, THE Hash_Controller SHALL leave the current selection unchanged and show no message.
4. IF `parsePassageHash` returns `{kind:'invalid'}` (for example for `#passage-0`, `#passage-16`, `#passage-07`, `#passage-+3`, `#passage-3x`, `#foo` or non-string input), THEN THE Hash_Controller SHALL ignore the hash, leave the current selection unchanged and show the Ghost_Message in the Status_Line.
5. THE Deep_Link_Module SHALL export `parsePassageHash`, which returns `{kind:'passage', n}` for a Valid_Hash, `{kind:'invalid'}` for any other non-empty or non-string input, and `{kind:'none'}` for an empty hash.

### Requirement 2: Keep the address bar in step with the selection

**User Story:** As a reader, I want the address to follow my selection and the back button to work, so that links and history behave as expected.

#### Acceptance Criteria

1. WHEN the reader selects a passage N and the current hash differs from `#passage-N`, THE Hash_Controller SHALL write `#passage-N` with `history.pushState`.
2. WHEN the reader selects a passage N and the current hash equals `#passage-N`, THE Hash_Controller SHALL leave the history unchanged.
3. WHEN the Hash_Controller writes the hash, THE Library SHALL leave the scroll position and the keyboard focus unchanged.
4. WHEN the reader presses the browser Back or Forward button to a history entry whose hash is a Valid_Hash, THE Hash_Controller SHALL re-select that passage and SHALL write no new history entry.
5. WHEN the reader presses the browser Back button to a history entry whose hash is empty, THE Hash_Controller SHALL leave the current selection unchanged and show no message (documented limitation: the selection does not revert to "none").
6. WHEN a selection comes from the hash, THE Hash_Controller SHALL add no history entry, so that one hash change causes at most one selection and no loop.

### Requirement 3: Copy a link

**User Story:** As a reader, I want a Copy link button, so that I can share the exact passage.

#### Acceptance Criteria

1. THE Deep_Link_Module SHALL build the link as `location.origin + location.pathname + location.search + "#passage-N"` from explicit arguments, with no read of the `window` object.
2. WHEN the reader activates Copy link with passage N selected, THE Library SHALL copy that link to the clipboard and set the Status_Line to "Link copied".
3. IF the clipboard API is missing or rejects the write, THEN THE Library SHALL show the link in a read-only, focusable, labelled text field that has its text selected, and SHALL set the Status_Line to "Copy the link from the box".
4. WHEN no passage is selected, THE Library SHALL disable Copy link and expose the reason in its accessible description.

### Requirement 4: Cite every layer of a passage

**User Story:** As a scholar, I want a ready citation of each witness of the selected passage, so that I can cite exactly what I am reading.

#### Acceptance Criteria

1. WHEN a passage N from 1 to 15 is given, THE Citation_Model SHALL return one citation entry for each of the four Layers, in the order 1541 Latin, Newton English, Newton Latin, modern rendering.
2. THE Citation_Model SHALL take each locator from the passage's own `layers.<key>.locator` in `data/tablet.json`, so that the 1541 Latin entry shows p. 363, the Newton English entry f. 2r–v, and the Newton Latin entry f. 6r.
3. THE Citation_Model SHALL cite the 1541 Latin layer as *De Alchemia* (Nuremberg: Johannes Petreius, 1541) with its locator, building the title, place, printer and year from Source_Constants, and SHALL give that entry no URL.
4. THE Citation_Model SHALL cite the Newton layers as Isaac Newton, Keynes MS 28, King's College Library, Cambridge, labelled "English translation" or "Latin copy", with the transcription cited as "The Chymistry of Isaac Newton, ed. William R. Newman, Indiana University, 2010, normalized text", and SHALL give only these two Newton entries the `whereVerified` URL of `newton-keynes-28`. The author name "Isaac Newton" maps to the `what` field of `newton-keynes-28`.
5. THE Citation_Model SHALL cite the modern rendering as "Modern rendering (original to this project)", with the Project_Field title, owner and year 2026, ending with the deep link of the passage.
6. THE Citation_Model SHALL end each non-modern entry with exactly the lowercase literal `accessed [date]` in both Styles and SHALL generate no date at build time or run time.
7. THE Citation_Model SHALL return the same text for the same passage, Style and base URL, regardless of the reading mode.
8. IF the passage number is not an integer from 1 to 15, THEN THE Citation_Model SHALL return the Ghost_Message and no entries.
9. THE Citation_Model SHALL produce no entry for `khunrath-1609` and no entry for Hortulanus.

### Requirement 5: Chicago and MLA styles

**User Story:** As a student, I want to switch between Chicago and MLA, so that I can match my assignment.

#### Acceptance Criteria

1. THE Citation_Panel SHALL start in Chicago style on every page load, and SHALL not store the Style in `localStorage`, `sessionStorage`, cookies or the URL.
2. WHEN the reader chooses a Style, THE Citation_Panel SHALL show all four entries in that Style and SHALL keep the same passage selected.
3. THE Citation_Model SHALL build Chicago and MLA text only from Template_Tokens, Source_Constants, Source_Fields, Project_Fields and the passage deep link, with no invented page, publisher, translator or date, and with none of the words "trans.", "translator" or "edited by". The only editor and the only date other than the project year are "William R. Newman" and "2010", both Source_Constants.
4. THE Citation_Model SHALL be covered by a provenance check that maps every fragment of every entry, for all 15 passages and both Styles, to a Template_Token, a Source_Constant, a Source_Field, a Project_Field or the passage deep link, and that fails on any unmapped fragment, including a phrase that appears in `research/sources.md` but not in the closed lists. A test SHALL assert that every Source_Constant occurs verbatim in `research/sources.md`, so that the list cannot drift.

### Requirement 6: Citation interface

**User Story:** As a reader using a keyboard, a screen reader or a phone, I want the citation controls to be usable, so that I can cite without a mouse.

#### Acceptance Criteria

1. WHEN a passage is selected, THE Citation_Panel SHALL appear in the provenance panel in both everyday mode and deep-study mode, with the same content in both.
2. THE Citation_Panel SHALL offer a Style choice and a Copy citation button, each with a visible text label, an accessible name, a visible focus ring and a keyboard-operable control.
3. WHEN the reader activates Copy citation, THE Library SHALL copy the four entries as plain text and set the Status_Line to "Citation copied".
4. IF the clipboard API is missing or rejects the write, THEN THE Library SHALL show the citation text in a read-only, labelled textarea with its text selected, and SHALL set the Status_Line to "Copy the citation from the box".
5. WHILE the viewport is 375 px wide, THE Citation_Panel SHALL show all controls without horizontal page scroll, with touch targets of at least 44 by 44 CSS px.
6. WHILE the reader prefers reduced motion, THE Citation_Panel SHALL show no animated transition.
7. THE Citation_Panel SHALL show body text with a contrast ratio of at least 4.5:1 against its background.

### Requirement 7: Code, tests and constraints

**User Story:** As a maintainer, I want pure, tested, safe code, so that the feature stays correct and inside the project rules.

#### Acceptance Criteria

1. THE Library SHALL keep the Citation_Model and the Deep_Link_Module free of DOM access, network calls and mutation of their arguments.
2. THE Library SHALL build all new DOM with the `el()` helper from `src/shared/dom.mjs`, and SHALL not assign any string from data or the URL to `innerHTML`.
3. THE Library SHALL keep the Content-Security-Policy meta tag in `index.html` unchanged and SHALL make no network request for this feature.
4. THE Library SHALL provide `node:test` tests that run over all 15 passages of `data/tablet.json` and cover parsing of valid and invalid hashes, link formatting, both Styles, the placeholder, the Source_Constant check against `research/sources.md`, the exclusion of Khunrath and Hortulanus, and mode independence.
5. WHEN `node --test` runs after this feature is added, THE Library SHALL pass every existing test and every new test.
