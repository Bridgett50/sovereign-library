# Requirements Document

## Introduction

This spec covers provenance and rights enforcement for "The Sovereign Library: First Working Shelf". It makes sure every word and every image in the app comes from a public-domain or original source on the allow-list, that the app shows where each item came from, and that the repo blocks anything else.

This spec owns:

- the allow-list data file (`data/rights-allowlist.json`)
- the provenance-bearing fields of `data/tablet.json` and the script that generates it from `research/sources.md`
- the validator (`scripts/validate.mjs`)
- the two Kiro hooks in `.kiro/hooks/`
- the data contract and UI for the Provenance panel and the image Credits panel
- the tests for all of the above

This spec does not own the scroll, the projector, or LUMINA. Those belong to the `scroll-projector` and `lumina-guide` specs. LUMINA response-composition tests and projector state tests are out of scope here. The one connection is that those specs read the Provenance_Model and Credits_Model defined below.

All facts, texts, dates and citations come only from `research/sources.md` and the steering file `.kiro/steering/rights-allowlist.md`. Nothing in this spec adds a source, date, manuscript or scholar that those two files do not contain.

## Assumptions

The user asked not to be questioned, so these assumptions were made. The design phase may refine them but must not contradict them.

1. **Allow-list JSON shape.** `data/rights-allowlist.json` is `{"version": 1, "sources": [{"id", "what", "rights", "whereVerified"}]}`. The four string fields copy the steering table cells verbatim, in table order.
2. **Layer keys.** Each passage has four layers: `latin1541`, `newtonLatin`, `newtonEnglish` and `modern`. The default view shows three of them (`latin1541`, `newtonEnglish`, `modern`). `newtonLatin` is a Deep-study witness. The layer-to-source mapping is fixed: `latin1541` to `petreius-1541`, `newtonLatin` and `newtonEnglish` to `newton-keynes-28`, `modern` to `original-2026`.
3. **Notes.** Each passage has a `notes` array. Each note has `kind` (`Documented`, `Translation note` or `Interpretation`), `text` and `sourceIds`. The nine verified differences in `research/sources.md` become Documented or Translation note entries. The three readings in `research/sources.md` become Interpretation entries.
4. **Images.** `data/tablet.json` has an `images` array. Each image has `id`, `file`, `title`, `sourceId`, `credit`, `rightsStatus` and `role` (`source-page` or `context`). The initial images are the Petreius 1541 page (`source-page`) and the Khunrath 1609 engraving (`context`).
5. **Hook payload.** A Kiro command hook receives JSON on stdin. For a write tool call, `tool_name` is the tool name, `tool_input.path` is the target path and `tool_input.text` is the full proposed content. Hooks run with the workspace root as the working directory.
6. **Hook coverage.** The PreToolUse matcher is `write`, as the brief specifies. It matches whole-file writes (`fs_write`). Edits made with other tools (`fs_append`, `str_replace`, shell copies) are not seen before they happen. The full validator run inside `node --test` after the edit catches them.
7. **Asset order.** A new file under `assets/` is only accepted after `data/tablet.json` already maps it. The author adds the `images` entry first, then the file. The pre-write check on `tablet.json` skips the file-exists check for that reason. The full validator performs it.
8. **Hook feedback.** For PostToolUse and PostFileSave, Kiro does not act on the exit code. The test hook therefore prints the `node --test` summary and mirrors its exit status, but cannot block anything.
9. **Links.** Source URLs appear as visible text and as ordinary anchor links with `rel="noopener noreferrer"`. Nothing loads from them until the user clicks.
10. **Modern rendering disclosure.** `research/sources.md` says the modern rendering was written Nov 6, 2026, reuses an earlier prototype by the same owner (repo Bridgett50/sovereign-library-shelf, disclosed), and was lightly revised Dec 2, 2026 where the 1541 Latin differs. The provenance for `original-2026` states this.
11. **Exit codes.** The validator exits 0 on success and 2 on any violation. A hook script exits 0 to allow and 2 to deny. A hook script that cannot parse its stdin exits 1 and writes a diagnostic to stderr. Exit 1 does not block the tool call.

## Glossary

- **Library_App**: The static web app "The Sovereign Library: First Working Shelf", opened from `index.html` through any static server.
- **Allow_List**: The file `data/rights-allowlist.json`, which lists the only sources permitted in the app's data and assets.
- **Steering_Table**: The table in `.kiro/steering/rights-allowlist.md`. It is the authoritative copy of the allow-list.
- **Source**: One Allow_List entry, identified by `id`: `petreius-1541`, `newton-keynes-28`, `khunrath-1609` or `original-2026`.
- **Source_Id**: A string in a `sourceId` or `sourceIds` field that refers to a Source.
- **Tablet_Data**: The file `data/tablet.json`.
- **Sources_Doc**: The file `research/sources.md`, the only permitted source of facts for the app.
- **Data_Builder**: The script `scripts/build-data.mjs`, which generates Tablet_Data from Sources_Doc.
- **Layer**: One text version of a passage (`latin1541`, `newtonLatin`, `newtonEnglish` or `modern`).
- **Note**: A labelled statement attached to a passage. Its `kind` is Documented, Translation note or Interpretation.
- **Statement_Label**: The visible text `Documented`, `Translation note` or `Interpretation` that marks a Note.
- **Image_Entry**: One element of the `images` array in Tablet_Data.
- **Asset_File**: Any file under `assets/`.
- **Validator**: The script `scripts/validate.mjs`. It has a command-line mode and an exported function that returns a list of violations.
- **Violation**: Any condition the Validator rejects.
- **Ghost_Error**: LUMINA's blocked-source message, exactly: `I'm a ghost, not a pirate. That source isn't on the allow-list.`
- **Provenance_Model**: The pure ES module that turns Tablet_Data and the Allow_List into per-passage, per-layer provenance records for the Provenance_Panel. It needs no DOM.
- **Credits_Model**: The pure ES module that turns Tablet_Data and the Allow_List into image credit records for the Credits_Panel and for image captions. It needs no DOM.
- **Provenance_Panel**: The UI component that shows the Provenance_Model records for the selected passage.
- **Credits_Panel**: The UI component that lists the Credits_Model records for every image.
- **Write_Guard**: The PreToolUse hook script `scripts/hooks/guard-write.mjs`.
- **Test_Hook**: The hook entries that run `node --test` after a write or a file save.
- **Hook_Files**: The JSON files in `.kiro/hooks/`.
- **Workspace_Root**: The repository root directory.

## Requirements

### Requirement 1: Allow-list data file

**User Story:** As the project owner, I want a machine-readable allow-list that matches the steering table, so that the validator and the app use the same rights decisions I approved.

#### Acceptance Criteria

1. THE Allow_List SHALL contain exactly four Sources with the ids `petreius-1541`, `newton-keynes-28`, `khunrath-1609` and `original-2026`.
2. THE Allow_List SHALL give each Source the string fields `id`, `what`, `rights` and `whereVerified`.
3. FOR ALL Sources, THE Allow_List SHALL hold `what`, `rights` and `whereVerified` values that are character-for-character equal to the matching Steering_Table cells, after Markdown emphasis markers are removed and surrounding whitespace is trimmed.
4. THE Allow_List SHALL contain no duplicate `id` values.
5. IF the Allow_List is missing, is not valid JSON, or lacks a required field, THEN THE Validator SHALL report a Violation.
6. IF the Allow_List contains a Source whose `id` is not in the Steering_Table, or omits a Source that is in the Steering_Table, THEN THE Validator SHALL report a Violation.

### Requirement 2: Tablet data generation and text fidelity

**User Story:** As the project owner, I want the tablet data generated from the research file, so that the app cannot state a text or fact that the research file does not contain.

#### Acceptance Criteria

1. WHEN the Data_Builder runs, THE Data_Builder SHALL write Tablet_Data from Sources_Doc without reading any network resource.
2. THE Tablet_Data SHALL contain exactly 15 passages numbered 1 to 15.
3. FOR ALL passages, THE Tablet_Data SHALL hold the four Layers `latin1541`, `newtonLatin`, `newtonEnglish` and `modern`, each with a non-empty `text`.
4. FOR ALL Layers, THE Tablet_Data SHALL hold a `text` that is character-for-character equal to the matching line in the matching passage section of Sources_Doc.
5. WHEN the Data_Builder runs twice on an unchanged Sources_Doc, THE Data_Builder SHALL write byte-identical Tablet_Data both times.
6. IF Sources_Doc lacks a passage section or a Layer line, THEN THE Data_Builder SHALL exit with status 2 and name the missing item on stderr.

### Requirement 3: Source identifiers on layers and images

**User Story:** As a reader, I want every text and image tied to a named source, so that I know where each thing came from.

#### Acceptance Criteria

1. FOR ALL Layers, THE Tablet_Data SHALL carry a `sourceId` and a `locator`. The `locator` is the citation position taken from Sources_Doc, such as `p. 363`, `f. 6r` or `f. 2r–v`. For `modern`, the `locator` is `this project, 2026`.
2. FOR ALL Image_Entries, THE Tablet_Data SHALL carry a `sourceId`, a `credit`, a `rightsStatus` and a `role`.
3. IF a Layer or Image_Entry has no `sourceId`, THEN THE Validator SHALL report a Violation that names the passage and Layer, or the image id.
4. IF a `sourceId` is not an `id` in the Allow_List, THEN THE Validator SHALL report a Violation that names the value and its location.
5. IF a Layer's `sourceId` differs from the Source assigned to that Layer key (`latin1541` to `petreius-1541`, `newtonLatin` and `newtonEnglish` to `newton-keynes-28`, `modern` to `original-2026`), THEN THE Validator SHALL report a Violation.
6. IF any Layer or Note cites `khunrath-1609`, THEN THE Validator SHALL report a Violation, because Khunrath is a decorative and context image only.
7. IF an Image_Entry cites `khunrath-1609` and its `role` is not `context`, THEN THE Validator SHALL report a Violation.
8. IF an Image_Entry cites `petreius-1541` and its `role` is not `source-page`, THEN THE Validator SHALL report a Violation.
9. IF a passage's `layers` object has a key other than `latin1541`, `newtonLatin`, `newtonEnglish` and `modern`, THEN THE Validator SHALL report a Violation that names the passage and the key, whether or not that layer's `sourceId` is on the Allow_List.
10. IF a `sourceId` or `sourceIds` value found anywhere in Tablet_Data (including inside an unknown layer or any other nested object) is not a string `id` in the Allow_List, THEN THE Validator SHALL report a Violation that names the value and its location. The Write_Guard applies the same checks to `tool_input.text`, so it denies such a write.

### Requirement 4: Statement labels

**User Story:** As a reader, I want facts, translation differences and possible meanings kept visibly apart, so that I never mistake speculation for evidence.

#### Acceptance Criteria

1. FOR ALL Notes, THE Tablet_Data SHALL carry a `kind` that equals `Documented`, `Translation note` or `Interpretation`, a non-empty `text`, and a `sourceIds` array with at least one Source_Id.
2. IF a Note has a missing or unrecognised `kind`, THEN THE Validator SHALL report a Violation.
3. IF an Interpretation Note's `sourceIds` does not include `original-2026`, THEN THE Validator SHALL report a Violation.
4. WHEN the Library_App renders a Note, THE Library_App SHALL show its Statement_Label as visible text next to the Note.
5. THE Library_App SHALL convey a Statement_Label through its text, so that the label is not conveyed by colour alone.
6. WHERE an Interpretation Note is the psychological or contemplative reading, THE Library_App SHALL also show the words "modern reading" with that Note.
7. WHEN the Library_App shows the `modern` Layer, THE Library_App SHALL label it "Modern rendering (original to this project)".
8. WHEN the Library_App shows the `newtonEnglish` Layer, THE Library_App SHALL label it as Newton's wording from Keynes MS 28 with normalized spelling.
9. WHEN the Library_App shows the `latin1541` Layer, THE Library_App SHALL label it as a transcription of the 1541 Petreius page in which printer's abbreviations are expanded.

### Requirement 5: Provenance_Model data contract

**User Story:** As a developer of the other specs, I want one tested data contract for provenance, so that the projector and LUMINA can show citations without reimplementing them.

#### Acceptance Criteria

1. WHEN the Provenance_Model receives a passage number from 1 to 15, THE Provenance_Model SHALL return one record for each Layer.
2. FOR ALL records, THE Provenance_Model SHALL include the Layer key, its display label, the Source `id`, the Source `what`, the Source `rights`, the Source `whereVerified`, and the Layer `locator`.
3. FOR ALL passages, THE Provenance_Model SHALL return the passage's Notes with their `kind` and the Source records for their `sourceIds`.
4. WHEN a record's Source is `original-2026`, THE Provenance_Model SHALL include the modern-rendering disclosure from Assumption 10.
5. IF the Provenance_Model receives a passage number that is not an integer from 1 to 15, THEN THE Provenance_Model SHALL return the unknown-passage Ghost message "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15." and no records.
6. FOR ALL passages, THE Provenance_Model SHALL return the same records when called twice with the same input and unchanged data.
7. THE Provenance_Model SHALL read only Tablet_Data and the Allow_List.

### Requirement 6: Provenance panel

**User Story:** As an everyday seeker, I want to see the source and rights of each layer of the passage I am reading, so that I can trust what I read.

#### Acceptance Criteria

1. WHEN a passage is selected, THE Provenance_Panel SHALL show one entry for each Layer, with the Layer label, the Source `what`, the Source `rights`, the `locator`, and the `whereVerified` citation.
2. WHEN a passage is selected, THE Provenance_Panel SHALL show that passage's Notes, each with its Statement_Label.
3. WHILE Deep-study mode is off, THE Provenance_Panel SHALL show the three default Layers, and WHILE Deep-study mode is on, THE Provenance_Panel SHALL also show the `newtonLatin` Layer and the full citation text for every Source.
4. WHERE a `whereVerified` value is a URL, THE Provenance_Panel SHALL show the URL as visible text and as an anchor with `rel="noopener noreferrer"`.
5. IF no passage is selected, THEN THE Provenance_Panel SHALL show a prompt that tells the reader to select a passage from 1 to 15.
6. THE Provenance_Panel SHALL build its content with DOM creation methods and `textContent`, so that no data string is parsed as HTML.
7. THE Library_App SHALL expose the Provenance_Panel as a mountable component that the `scroll-projector` spec embeds in the examine view, so that this spec does not change projector state.

### Requirement 7: Image credits

**User Story:** As a reader and a rights reviewer, I want every image shown with its credit and rights status, so that I can see nothing is used without permission.

#### Acceptance Criteria

1. THE Credits_Model SHALL return one record for each Image_Entry with its title, `credit`, `rightsStatus`, `role`, Source `what`, Source `rights` and Source `whereVerified`.
2. THE Credits_Panel SHALL list every Image_Entry in Tablet_Data, with the credit and rights status of each.
3. WHEN the Library_App displays an image anywhere in the UI, THE Library_App SHALL show that image's credit and rights status in a caption next to the image.
4. THE Credits_Panel SHALL be reachable from the main page by keyboard, so that the credits are available at all times and not only after a passage is selected.
5. WHEN the Credits_Panel shows the Petreius 1541 page, THE Credits_Panel SHALL state that the source is Wikimedia Commons, marked Public domain, from e-rara (the Commons page does not name the holding library), and that the foot of the page carries the signature "Z" and the catchword "Hortula="; this build does not use the following text.
6. WHEN the Credits_Panel shows the Khunrath 1609 engraving, THE Credits_Panel SHALL state that it is a context image only and that it is from Houghton Library.
7. IF an Image_Entry lacks a `credit` or a `rightsStatus`, THEN THE Validator SHALL report a Violation.
8. IF an image file fails to load, THEN THE Library_App SHALL show the message "The candle flickered and a page didn't load. Refresh and I'll relight it." in place of the image, and SHALL keep the image's credit text visible.
9. THE Credits_Panel SHALL build its content with DOM creation methods and `textContent`.

### Requirement 8: Validator rules

**User Story:** As the project owner, I want one validator that rejects any source not on the allow-list, so that unapproved material cannot enter the repo.

#### Acceptance Criteria

1. WHEN `node scripts/validate.mjs` finds no Violation, THE Validator SHALL exit with status 0 and print a one-line success message to stdout.
2. IF the Validator finds one or more Violations, THEN THE Validator SHALL exit with status 2.
3. IF the Validator finds one or more Violations, THEN THE Validator SHALL write the Ghost_Error as the first line of stderr, followed by one detail line for each Violation that gives its file, its location and the reason.
4. THE Validator SHALL check Tablet_Data against the Allow_List for every rule in Requirements 1, 3, 4 and 7.
5. THE Validator SHALL check that the Allow_List matches the Steering_Table when the Steering_Table file exists.
6. THE Validator SHALL export a function that takes a root directory and returns the list of Violations without exiting the process, so that tests and hook scripts call the same checks.
7. THE Validator SHALL read only files inside the root directory it is given, and SHALL make no network request.
8. IF the Validator is run twice on unchanged files, THEN THE Validator SHALL return the same Violations in the same order both times.

### Requirement 9: Assets and malformed data

**User Story:** As the project owner, I want unmapped files and broken data caught, so that no stray image or damaged file slips past the rights check.

#### Acceptance Criteria

1. IF a file under `assets/` is not named by the `file` field of an Image_Entry, THEN THE Validator SHALL report a Violation that names the file.
2. IF an Image_Entry's `file` does not exist on disk, THEN THE Validator SHALL report a Violation that names the image id.
3. IF an Image_Entry's `file` is outside `assets/` or contains a `..` path segment, THEN THE Validator SHALL report a Violation.
4. IF two Image_Entries have the same `id` or the same `file`, THEN THE Validator SHALL report a Violation.
5. WHEN an Image_Entry cites `original-2026`, THE Validator SHALL accept the file as original art made for this project.
6. IF Tablet_Data is missing or is not valid JSON, THEN THE Validator SHALL report a Violation, and SHALL exit with status 2 and the Ghost_Error.
7. IF Tablet_Data has the wrong type for a field, a missing required field, a passage number that is not an integer from 1 to 15, or a duplicate passage number, THEN THE Validator SHALL report a Violation for each such fault.
8. WHEN Tablet_Data contains malformed data, THE Validator SHALL report Violations and finish without throwing an uncaught exception.
9. IF `assets/` holds a file that is a symbolic link, THEN THE Validator SHALL report a Violation.

### Requirement 10: Pre-write rights guard hook

**User Story:** As the project owner, I want the agent blocked before it writes a bad source into the repo, so that violations never reach disk.

#### Acceptance Criteria

1. THE Hook_Files SHALL include a file `.kiro/hooks/rights-guard.json` of the form `{"version":"v1","hooks":[{"name","trigger":"PreToolUse","matcher":"write","action":{"type":"command","command"},"timeout":30,"enabled":true}]}`.
2. WHEN the Write_Guard receives JSON on stdin whose `tool_input.path` resolves, after normalisation against the Workspace_Root, to a location outside `data/` and `assets/`, THE Write_Guard SHALL exit with status 0 and print nothing.
3. WHEN the Write_Guard receives a write to `data/tablet.json`, THE Write_Guard SHALL run the Validator checks on `tool_input.text` and on the Allow_List and Asset_Files already on disk.
4. WHEN the Write_Guard receives a write to `data/rights-allowlist.json`, THE Write_Guard SHALL run the Allow_List checks of Requirement 1 on `tool_input.text`.
5. WHEN the Write_Guard receives a write to a path under `assets/`, THE Write_Guard SHALL check that the path is named by an Image_Entry in the Tablet_Data on disk whose `sourceId` is on the Allow_List.
6. IF the Write_Guard finds a Violation, THEN THE Write_Guard SHALL exit with status 2 and write the Ghost_Error followed by the Violation detail lines to stderr.
7. IF the Write_Guard finds no Violation for a write to `data/` or `assets/`, THEN THE Write_Guard SHALL exit with status 0.
8. IF `tool_input.path` contains a `..` segment that leaves `data/` or `assets/`, or is a symbolic-link path, THEN THE Write_Guard SHALL treat the write as a write to the resolved location and apply the rules above to it.
9. IF the Write_Guard's stdin is empty or is not valid JSON, THEN THE Write_Guard SHALL exit with status 1 and write a diagnostic to stderr.
10. IF the payload contains no `tool_input.path`, THEN THE Write_Guard SHALL exit with status 0 and print nothing.
11. THE Write_Guard SHALL complete within the hook `timeout` of 30 seconds.

### Requirement 11: Post-write test hook

**User Story:** As the project owner, I want the test suite to run after every write and file save, so that a broken change shows up straight away.

#### Acceptance Criteria

1. THE Hook_Files SHALL include a file `.kiro/hooks/run-tests.json` that contains one hook with `trigger` `PostToolUse` and `matcher` `write`, and one hook with `trigger` `PostFileSave` and a `matcher` that matches the paths ending in `.mjs`, `.js`, `.json`, `.html`, `.css` or `.md`.
2. FOR ALL hooks in `run-tests.json`, THE Hook_Files SHALL set `action.type` to `command`, `action.command` to a command that runs `node --test`, `timeout` to 30, and `enabled` to `true`.
3. WHEN a Test_Hook command runs, THE Test_Hook SHALL print the `node --test` summary and exit with the same status that `node --test` returns.
4. THE Test_Hook SHALL write no file in the workspace.
5. THE Test_Hook SHALL finish a run of the full test suite within 30 seconds.

### Requirement 12: Hook file format

**User Story:** As the project owner, I want the hook files to be valid and reviewable, so that the Kiro evidence in the repo is clear.

#### Acceptance Criteria

1. FOR ALL Hook_Files, THE Hook_Files SHALL be valid JSON with `version` equal to `v1` and a non-empty `hooks` array.
2. FOR ALL hooks, THE Hook_Files SHALL give `name`, `trigger`, `action.type`, `action.command`, `timeout` and `enabled`.
3. FOR ALL hooks that use the `PreToolUse`, `PostToolUse`, `PostFileSave` triggers, THE Hook_Files SHALL give a `matcher` that is a valid regular expression.
4. THE Hook_Files SHALL contain no shell command that makes a network request or reads a secret.
5. THE Hook_Files SHALL be committed to the repository and SHALL NOT be listed in `.gitignore`.

### Requirement 13: Security, CSP and offline constraints

**User Story:** As the project owner, I want the app to load nothing from outside and to build no HTML from data strings, so that provenance text cannot become an attack path.

#### Acceptance Criteria

1. THE Library_App SHALL set a Content-Security-Policy `<meta>` tag in `index.html` that allows scripts, styles, images and fetches from `'self'` only, and that sets `default-src 'none'`, `base-uri 'none'` and `form-action 'none'`.
2. THE Library_App SHALL load no script, stylesheet, font, image or fetch from an `http://`, `https://` or protocol-relative URL.
3. THE Provenance_Panel, THE Credits_Panel, THE Provenance_Model and THE Credits_Model SHALL contain no use of `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or `new Function`.
4. THE Library_App SHALL contain no API key, token or other secret.
5. WHEN a data string is shown in the DOM, THE Library_App SHALL insert it as text.

### Requirement 14: Accessibility and mobile for the panels

**User Story:** As a reader on a phone or with a screen reader, I want the provenance and credits to be fully usable, so that rights information is not reserved for mouse users on large screens.

#### Acceptance Criteria

1. THE Provenance_Panel and THE Credits_Panel SHALL be operable with the keyboard alone, with a visible focus ring on every interactive element.
2. THE Provenance_Panel and THE Credits_Panel SHALL each have a landmark or heading with an accessible name, so that a screen reader can navigate to them.
3. FOR ALL images, THE Credits_Panel SHALL give a text alternative that names the image and its source.
4. WHEN a Statement_Label is shown, THE Library_App SHALL expose the label text to assistive technology.
5. THE Provenance_Panel and THE Credits_Panel SHALL show body text with a colour contrast ratio of at least 4.5:1 against its background.
6. WHILE the viewport width is 360 CSS pixels or more, THE Provenance_Panel and THE Credits_Panel SHALL show all content without horizontal scrolling, and SHALL give tap targets at least 44 by 44 CSS pixels.
7. WHILE the user's system requests reduced motion, THE Provenance_Panel and THE Credits_Panel SHALL show no animation.
8. WHEN the Credits_Panel opens, THE Credits_Panel SHALL move keyboard focus into the panel, and WHEN it closes, THE Credits_Panel SHALL return focus to the control that opened it.

### Requirement 15: Tests

**User Story:** As the project owner, I want a zero-dependency test suite that proves these rules, so that I can show the enforcement works.

#### Acceptance Criteria

1. THE test suite SHALL run with `node --test` using only Node's built-in modules and no installed package.
2. THE test suite SHALL cover data integrity: 15 passages, four Layers each, text equal to Sources_Doc, and `sourceId`, `kind` and `locator` present everywhere they are required.
3. THE test suite SHALL cover the Allow_List: parity with the Steering_Table, and a failing case for each of an added Source, a removed Source and an edited cell.
4. THE test suite SHALL cover the Validator with one failing fixture for each rule in Requirements 3, 4, 7 and 9, and SHALL assert exit status 2 and the exact Ghost_Error as the first stderr line for each.
5. THE test suite SHALL run the Validator on the real repository data and assert exit status 0.
6. THE test suite SHALL cover the Write_Guard by piping JSON to stdin and asserting the exit status: 0 for an unrelated path, 0 for a valid `tablet.json`, 2 for a `tablet.json` with an unknown `sourceId`, 2 for a `tablet.json` with a missing `sourceId`, 2 for an unmapped `assets/` path, 2 for an altered Allow_List, 1 for invalid JSON on stdin, and 0 for a payload with no path.
7. THE test suite SHALL cover the Hook_Files: valid JSON, required fields, valid `matcher` regular expressions, the `rights-guard.json` and `run-tests.json` entries of Requirements 10 and 11, and that the commands point to scripts that exist.
8. THE test suite SHALL cover the Provenance_Model and Credits_Model contracts of Requirements 5 and 7, including the unknown-passage Ghost message, and SHALL run them without a DOM.
9. THE test suite SHALL scan the source files of the panels and models for the forbidden constructs in Requirement 13 and for external URLs in `index.html`.
10. THE test suite SHALL use temporary directories for fixtures and SHALL leave the real `data/` and `assets/` files unchanged.
11. THE test suite SHALL finish within 30 seconds.
