# Design Document

## Overview

This spec builds the provenance and rights-enforcement layer of The Sovereign Library. It is the part of the
system that guarantees the "truth rules" in `product.md` are not just intentions but checked facts: every word
and every image the app can show traces back to one of the four allow-listed sources, and that trace is visible
to the reader.

Five pieces, all pure or near-pure and all offline:

1. **Allow_List** (`data/rights-allowlist.json`) — a hand-authored, machine-readable copy of the Steering_Table.
2. **Data_Builder** (`scripts/build-data.mjs`) — a deterministic, offline script that turns `research/sources.md`
   into `data/tablet.json`.
3. **Validator** (`scripts/validate.mjs`) — a set of pure check functions plus a thin CLI wrapper, shared by the
   test suite, the CLI, and the pre-write hook.
4. **Kiro hooks** (`.kiro/hooks/rights-guard.json`, `.kiro/hooks/run-tests.json`) — a `PreToolUse` guard that
   reuses the Validator's check functions against *proposed* content before it reaches disk, and a
   `PostToolUse`/`PostFileSave` pair that reruns the test suite.
5. **Provenance_Model / Credits_Model / Provenance_Panel / Credits_Panel** — pure ES modules and two small DOM
   components that the `scroll-projector` spec embeds, and that `lumina-guide` can read for citations.

This spec does not render the scroll, the projector shell, or LUMINA's sentences. It produces the data contract
and the two panels those specs mount. Everything here runs with zero dependencies, no build step, and no network
access, per `tech.md`.

## Architecture

```mermaid
flowchart LR
    SRC[research/sources.md] -->|build-data.mjs| TABLET[data/tablet.json]
    STEER[.kiro/steering/rights-allowlist.md] -.authored by hand, mirrored into.-> ALLOW[data/rights-allowlist.json]
    ASSETS[assets/*.jpg]

    subgraph Validator Core
        CORE[checks/*.mjs pure functions]
    end

    TABLET --> CORE
    ALLOW --> CORE
    ASSETS --> CORE
    STEER --> CORE

    CORE --> CLI[scripts/validate.mjs CLI]
    CORE --> GUARD[scripts/hooks/guard-write.mjs]
    CORE --> TESTS[test/*.test.mjs]

    GUARD -. reads .-> HOOKJSON1[.kiro/hooks/rights-guard.json]
    TESTHOOK[.kiro/hooks/run-tests.json] --> RUNTESTS["node --test"]

    TABLET --> PMODEL[Provenance_Model]
    ALLOW --> PMODEL
    TABLET --> CMODEL[Credits_Model]
    ALLOW --> CMODEL

    PMODEL --> PPANEL[Provenance_Panel]
    CMODEL --> CPANEL[Credits_Panel]

    PPANEL -.mounted by.-> PROJECTOR[scroll-projector spec]
    PMODEL -.read by.-> LUMINA[lumina-guide spec]
    CMODEL -.read by.-> LUMINA
```

### Key architectural decision: a shared, pluggable file source

Requirement 10 asks the pre-write hook to run "the Validator checks" against content that **does not exist on
disk yet** (`tool_input.text`, the proposed write) combined with files that **do** exist on disk (the allow-list,
the assets, or — for an asset write — the already-written `tablet.json`). Requirement 8.6 separately requires the
Validator's core logic to be an exported, non-exiting function reusable by tests.

Both requirements are satisfied by one decision: **every check function reads through a small `FileSource`
interface, never through `node:fs` directly.**

```js
// scripts/checks/file-source.mjs
// FileSource: { readFile(relPath) -> string|null, exists(relPath) -> boolean,
//               listDir(relPath) -> string[], isSymlink(relPath) -> boolean,
//               resolve(relPath) -> absolute path, confined to root }
export function createFsSource(rootDir) { ... }          // real filesystem, path-containment checked
export function createOverlaySource(base, overrides) { ... } // same interface; overrides: Map<relPath, string|null>
```

* `createFsSource(rootDir)` resolves every relative path against `rootDir`, rejects any path (after resolving
  `..` segments and symlinks) that escapes `rootDir`, and never issues a network call — this is what satisfies
  Requirement 8.7.
* `createOverlaySource(base, overrides)` wraps a base source; `readFile` returns the override string when the
  relative path is in the `overrides` map (a `null` override means "treat as deleted"), otherwise delegates to
  `base`. This is what lets the Write_Guard validate a **proposed** `tablet.json` against the **on-disk**
  allow-list and assets without writing anything, and lets tests build "almost-real" fixtures cheaply.

The CLI (`scripts/validate.mjs`), the test suite, and `scripts/hooks/guard-write.mjs` all call the exact same
`runAllChecks(fileSource)` function from `scripts/checks/index.mjs`. The only thing that differs between them is
which `FileSource` they construct. This is the design's main lever for reuse and for testability without a real
filesystem round-trip.

### File layout introduced by this spec

```
data/
  tablet.json
  rights-allowlist.json
scripts/
  build-data.mjs
  validate.mjs
  checks/
    file-source.mjs
    allow-list.mjs        # Requirement 1
    tablet-schema.mjs      # Requirements 3, 4, 7 (shape + reference integrity)
    source-rules.mjs       # Requirement 3 (layer/image <-> source invariants)
    assets.mjs             # Requirement 9
    violation.mjs          # Violation type + ghost error + formatting
    index.mjs              # runAllChecks(fileSource) -> Violation[]
  hooks/
    guard-write.mjs        # Write_Guard (Requirement 10)
    run-tests.mjs          # Test_Hook wrapper (Requirement 11)
src/
  provenance/
    provenance-model.mjs   # Requirement 5
    provenance-panel.mjs    # Requirement 6
  credits/
    credits-model.mjs       # Requirement 7 (model half)
    credits-panel.mjs       # Requirement 7 (panel half)
  shared/
    dom.mjs                 # el(), text-only DOM helpers (Requirement 13.3/13.5)
    ghost-messages.mjs       # the four fixed LUMINA ghost strings, single source of truth
.kiro/hooks/
  rights-guard.json
  run-tests.json
test/
  allow-list.test.mjs
  build-data.test.mjs
  validator.test.mjs
  write-guard.test.mjs
  hooks-format.test.mjs
  provenance-model.test.mjs
  credits-model.test.mjs
  panels.test.mjs
  security-scan.test.mjs
  fixtures/
    gen-tablet.mjs           # hand-rolled generators used by the property tests
    gen-sources-md.mjs
```

All new runtime code is ES modules (`"type": "module"` or `.mjs` extension), matching `tech.md`'s "no build
step" constraint — nothing here is transpiled or bundled.

## Components and Interfaces

### 1. Allow_List (`data/rights-allowlist.json`)

Hand-authored once, re-checked on every Validator run against the Steering_Table. Shape is defined in
[Data Models](#allow_list-shape).

### 2. Data_Builder (`scripts/build-data.mjs`)

```js
export function parseSourcesDoc(markdownText) -> { passages: RawPassage[] }  // pure, no fs
export function buildTabletData(parsed) -> TabletData                        // pure, deterministic
// CLI: reads research/sources.md, calls both, writes data/tablet.json with a
// trailing newline and sorted/stable key order, exits 2 + stderr on any missing section/line.
```

`parseSourcesDoc` recognizes, per passage section (`### Passage N`), four bullet lines beginning
`- Latin (petreius-1541):`, `- Latin (newton-keynes-28, ...):`, `- English (newton-keynes-28, ...):`, and
`- Modern rendering (original-2026):`, in that order, and extracts the text after the first `:` on each line
verbatim (only the trailing newline is stripped — internal spacing and punctuation are untouched, satisfying
Requirement 2.4's character-for-character rule). The `locator` for the two Newton layers (`f. 2r–v` / `f. 6r`)
and the Latin-1541 layer (`p. 363`) is read from the parenthetical in that same bullet line; `modern`'s locator
is always the literal string `this project, 2026`.

Because `buildTabletData` is a pure function of `parseSourcesDoc`'s output, and the CLI writes with a fixed key
order and a canonical `JSON.stringify(..., 2) + "\n"`, two runs over an unchanged file produce byte-identical
output (Requirement 2.5).

### 3. Validator (`scripts/validate.mjs` + `scripts/checks/*`)

```js
// scripts/checks/index.mjs
export function runAllChecks(fileSource) -> Violation[]

// scripts/checks/violation.mjs
export const GHOST_ERROR = "I'm a ghost, not a pirate. That source isn't on the allow-list.";
export function makeViolation({ rule, file, location, message }) -> Violation
export function formatReport(violations) -> string   // Ghost_Error line + one detail line each
```

Each `checks/*.mjs` module exports a function `(fileSource, context) -> Violation[]` where `context` carries
already-parsed allow-list / tablet-data so modules don't re-parse JSON repeatedly:

* `allow-list.mjs` — Requirement 1: four fixed ids, four string fields, verbatim-after-trim-and-markdown-strip
  equality against the Steering_Table (parsed with a tiny, purpose-built Markdown-table-row splitter, not a
  general Markdown parser), no duplicates, Allow_List/Steering_Table id-set parity.
* `tablet-schema.mjs` — Requirements 3 (field presence; sourceId resolves to an allow-listed id), 4 (Note
  `kind`/`text`/`sourceIds` shape; Interpretation must cite `original-2026`), 7.7 (image `credit`/`rightsStatus`
  presence), 9.7/9.8 (type errors, missing fields, passage-number range/duplicates — reported individually,
  never throwing).
* `source-rules.mjs` — Requirement 3's fixed invariants: layer-key → source-id mapping; no Layer/Note may cite
  `khunrath-1609`; an image citing `khunrath-1609` must have `role: "context"`; an image citing `petreius-1541`
  must have `role: "source-page"`.
* `assets.mjs` — Requirement 9's file-system rules: every file under `assets/` is named by some `images[].file`
  and vice versa; no `file` escapes `assets/` or contains a `..` segment; no duplicate `id`/`file`; no symlink
  under `assets/`.

`scripts/validate.mjs` is the thin CLI: build `createFsSource(rootDir)`, call `runAllChecks`, print the one-line
success message and exit 0 on an empty list, or print `formatReport(violations)` to stderr and exit 2 otherwise.
`rootDir` defaults to `process.cwd()` and can be overridden by an argument (tests pass a temp directory).

### 4. Kiro hooks

**`scripts/hooks/guard-write.mjs`** (the Write_Guard, run by `.kiro/hooks/rights-guard.json`):

```js
export function decide(payloadJsonText, rootDir) -> { exitCode: 0 | 1 | 2, stderr: string }
// CLI: reads stdin, calls decide(stdin, process.cwd()), writes stderr, process.exit(exitCode)
```

`decide` parses the payload; on parse failure or empty stdin, returns `{ exitCode: 1, stderr: diagnostic }`
(Requirement 10.9). Otherwise it reads `tool_input.path`, resolves it against `rootDir` with the same
containment/symlink normalization `createFsSource` uses (Requirement 10.8), and:

* outside `data/` and `assets/` → `{ exitCode: 0, stderr: "" }` (10.2);
* `data/tablet.json` → build `createOverlaySource(createFsSource(rootDir), Map([["data/tablet.json", tool_input.text]]))`,
  call `runAllChecks`, drop `assets.missing-file` Violations (Assumption 7: the `images[]` entry is written before its file), map result to exit 2/0 (10.3);
* `data/rights-allowlist.json` → same overlay approach, but only run `allow-list.mjs`'s check (10.4);
* under `assets/` → read the on-disk `tablet.json` (unmodified — no overlay needed), confirm some `images[]`
  entry's `file` matches the written path and that entry's `sourceId` is allow-listed (10.5);
* no `tool_input.path` at all → `{ exitCode: 0, stderr: "" }` (10.10).

Reusing `runAllChecks` over an overlay source — rather than re-implementing any rule inside the hook — is what
makes the hook's verdict provably identical to the Validator's verdict on the same content (see Property 25).

**`scripts/hooks/run-tests.mjs`** (the Test_Hook, run by `.kiro/hooks/run-tests.json`): spawns
`node --test`, streams its stdout/stderr through unchanged, and exits with its child's exit code. It writes no
file (Requirement 11.4).

**`.kiro/hooks/rights-guard.json`** and **`.kiro/hooks/run-tests.json`** follow the schema in
`createHook`'s description: `{"version":"v1","hooks":[{"name","trigger","matcher","action":{"type":"command","command"},"timeout":30,"enabled":true}]}`.
`rights-guard.json` has one `PreToolUse` hook matched on `matcher: "write"` (actually `"^(fs_write|write)$"` to
match the write-tool name exactly, still satisfying "matcher is write" per Requirement 10.1 while being a valid
regex per Requirement 12.3) running `node scripts/hooks/guard-write.mjs`. `run-tests.json` has two hooks: a
`PostToolUse`/`write` hook and a `PostFileSave` hook matched on `\.(mjs|js|json|html|css|md)$`, both running
`node scripts/hooks/run-tests.mjs`.

### 5. Provenance_Model (`src/provenance/provenance-model.mjs`)

```js
export const UNKNOWN_PASSAGE_MESSAGE = "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15.";

export function getProvenance(tabletData, allowList, passageNumber) -> {
  passage: number | null,
  records: ProvenanceRecord[],   // one per Layer, [] if passage is invalid
  notes: ProvenanceNote[],       // [] if passage is invalid
  message: string | null,        // UNKNOWN_PASSAGE_MESSAGE if passage is invalid, else null
}
```

`getProvenance` is a pure function: it only reads its two data arguments (Requirement 5.7), never mutates them,
and returns `UNKNOWN_PASSAGE_MESSAGE` with empty arrays for any `passageNumber` that is not an integer in
`1..15` (Requirement 5.5). Each `ProvenanceRecord` always carries all four Layers' data (model does not filter by
Deep-study mode — the Panel decides what to show, see below) with the full field set from Requirement 5.2, plus
a `disclosure` field (the Assumption-10 text) set only when that record's source is `original-2026` (Requirement
5.4). Each `ProvenanceNote` carries `kind`, `text`, and `sources: SourceRecord[]` — the resolved allow-list
records for every id in that Note's `sourceIds` (Requirement 5.3).

### 6. Provenance_Panel (`src/provenance/provenance-panel.mjs`)

```js
export function createProvenancePanel(container) -> {
  show(passageNumber, { deepStudy = false } = {}),
  showEmptyPrompt(),
  element: HTMLElement,
}
```

A pure-DOM component built entirely with `document.createElement` + `.textContent` (never `innerHTML`), so it is
safe by construction against Requirement 13.3/13.5 regardless of what the data contains. `show()` calls
`getProvenance`, then renders:

* a heading (`<h2>`, accessible name "Provenance", Requirement 14.2) and a `<dl>` with one `<div>` entry per
  rendered Layer — `latin1541`, `newtonEnglish`, `modern` always, plus `newtonLatin` only when `deepStudy` is
  true (Requirement 6.3) — each entry showing the Layer label, `what`, `rights`, `locator`, and `whereVerified`
  (Requirement 6.1);
* for any `whereVerified` value that starts with `http://` or `https://`, an `<a>` with that exact text as its
  `textContent`, `rel="noopener noreferrer"`, and `target="_blank"`; otherwise the value is shown as plain text
  only (Requirement 6.4);
* a `<ul>` of Notes, each `<li>` holding a `<span class="label">` whose `textContent` is the exact
  Statement_Label (Requirement 4.4/4.5 — text, not colour, carries the meaning) plus the note text and, for the
  psychological/contemplative Interpretation note specifically (matched by its fixed id in `tablet.json`, not by
  guessing from text), the extra words "modern reading" (Requirement 4.6);
* a fixed-text empty-state (`showEmptyPrompt()`) reading "Select a passage from 1 to 15 to see its provenance."
  when nothing is selected (Requirement 6.5).

`createProvenancePanel` is this spec's half of the contract with `scroll-projector`: that spec owns *when*
`show`/`showEmptyPrompt` is called (on select/deselect/deep-study-toggle); this spec owns what gets rendered
when it is (Requirement 6.7).

### 7. Credits_Model (`src/credits/credits-model.mjs`)

```js
export function getCredits(tabletData, allowList) -> CreditsRecord[]  // one per images[] entry, same order
```

### 8. Credits_Panel (`src/credits/credits-panel.mjs`)

```js
export function createCreditsPanel(tabletData, allowList) -> {
  open(returnFocusEl: HTMLElement),
  close(),
  element: HTMLElement,  // a <dialog>-like panel, hidden until open()
}
```

Reachable from the main page via a persistent "Credits" button in `index.html` (Requirement 7.4), built the same
text-only way as the Provenance_Panel. `open()` moves focus to the panel's first interactive element and traps
`Tab`/`Shift+Tab` inside it; `close()` (on `Escape` or a close button) returns focus to `returnFocusEl`
(Requirement 14.8). Every image `<img>` the panel renders carries an `alt` naming the image's `title` and its
Source's `what` (Requirement 14.3), and a caption `<figcaption>` showing `credit` + `rightsStatus`
(Requirements 7.2, 7.3). `<img>` tags get an `onerror` handler that swaps in the fixed offline-asset ghost text
("The candle flickered and a page didn't load. Refresh and I'll relight it.") while leaving the caption visible
(Requirement 7.8). The two seeded images get their fixed extra sentences (Requirements 7.5, 7.6) from
`notes`-like fields on their `tablet.json` entries (see Data Models), not hard-coded in the panel, so the panel
code stays source-agnostic and the facts stay traceable to `research/sources.md`.

### `src/shared/dom.mjs` and `src/shared/ghost-messages.mjs`

`dom.mjs` exports one helper, `el(tag, { attrs = {}, text } = {}, children = [])`, used by both panels, which
sets attributes via `setAttribute` and sets `text` via `.textContent` only — centralizing the "never build HTML
from a string" rule in one audited place rather than repeating it. `ghost-messages.mjs` exports the four fixed
strings from `lumina-voice.md` as named constants (`UNKNOWN_PASSAGE`, `GHOST_ERROR`, `EMPTY_COMPARE`,
`OFFLINE_ASSET`) so this spec, the Validator, and the hooks all quote the exact same text instead of
re-typing it.

## Data Models

### Allow_List shape

```json
{
  "version": 1,
  "sources": [
    { "id": "petreius-1541", "what": "...", "rights": "...", "whereVerified": "https://..." },
    { "id": "newton-keynes-28", "what": "...", "rights": "...", "whereVerified": "http://..." },
    { "id": "khunrath-1609", "what": "...", "rights": "...", "whereVerified": "https://..." },
    { "id": "original-2026", "what": "...", "rights": "...", "whereVerified": "this repo" }
  ]
}
```

### Tablet_Data shape

```json
{
  "version": 1,
  "passages": [
    {
      "number": 1,
      "layers": {
        "latin1541":     { "text": "...", "sourceId": "petreius-1541",   "locator": "p. 363" },
        "newtonLatin":    { "text": "...", "sourceId": "newton-keynes-28", "locator": "f. 6r" },
        "newtonEnglish":  { "text": "...", "sourceId": "newton-keynes-28", "locator": "f. 2r–v" },
        "modern":         { "text": "...", "sourceId": "original-2026",   "locator": "this project, 2026" }
      },
      "notes": [
        { "id": "p1-doc-1", "kind": "Documented", "text": "...", "sourceIds": ["petreius-1541", "newton-keynes-28"] },
        { "id": "p1-interp-psych", "kind": "Interpretation", "text": "...", "sourceIds": ["original-2026"], "isModernReading": true }
      ]
    }
  ],
  "images": [
    {
      "id": "petreius-page-363",
      "file": "assets/sources/tabula-smaragdina-petreius-1541.jpg",
      "title": "Tabula Smaragdina, De Alchemia (1541), p. 363",
      "sourceId": "petreius-1541",
      "credit": "Wikimedia Commons, marked Public domain, source e-rara (the Commons page does not name the holding library)",
      "rightsStatus": "Public domain",
      "role": "source-page",
      "extraCaption": "The foot of the page carries the signature \"Z\" and the catchword \"Hortula=\". This build does not use the following text."
    },
    {
      "id": "khunrath-engraving-1609",
      "file": "assets/sources/khunrath-amphitheatrum-1609.jpg",
      "title": "Emerald Tablet engraving, Amphitheatrum sapientiae aeternae (1609)",
      "sourceId": "khunrath-1609",
      "credit": "Houghton Library, Public domain (Wikimedia Commons)",
      "rightsStatus": "Public domain",
      "role": "context",
      "extraCaption": "Context image only."
    }
  ]
}
```

**This shape is the canonical `data/tablet.json` schema for the whole project.** As built by
`scripts/build-data.mjs`: layer order is `latin1541`, `newtonLatin`, `newtonEnglish`, `modern`; Note ids are
`p<N>-doc-<item>` (Documented), `p<N>-tn-<item>` (Translation note) and `p<N>-interp-alch|cosmo|psych`
(Interpretation), where `<item>` is the number in the "Verified differences" list of `research/sources.md`.
Item 9 is the only Documented Note (it states what the witnesses do not contain); items 1 to 8 are Translation
notes. A difference Note cites `petreius-1541` and `newton-keynes-28` when its text mentions 1541, "both" or
"either witness", else only `newton-keynes-28`. Note text is copied from `research/sources.md` with the
"Passage N:" prefix and Markdown emphasis markers removed. The three Interpretation Notes appear on every
passage and cite `original-2026`; only the psychological one has `isModernReading: true`. Every passage has all
four Layers, so consumers can rely on that.

`notes[].isModernReading: true` is the explicit marker the Provenance_Panel uses for Requirement 4.6, instead of
string-matching note text. `images[].extraCaption` is the explicit field the Credits_Panel uses for Requirements
7.5/7.6, instead of hard-coding those two sentences in panel code — both facts still originate only from
`research/sources.md`/`rights-allowlist.md` and are copied in by `build-data.mjs` and by hand respectively (the
image array is authored directly, since Data_Builder only generates passage data from `sources.md`; the two
`extraCaption` strings are typed once, verified by a unit test against the literal sentences in Requirement 7.5/7.6).

### Violation shape

```ts
type Violation = {
  rule: string;       // e.g. "req3.sourceId-unknown"
  file: string;        // relative path, e.g. "data/tablet.json"
  location: string;    // e.g. "passage 4 / layer newtonLatin" or "image khunrath-engraving-1609"
  message: string;      // human-readable reason, included in the stderr detail line
};
```

### ProvenanceRecord / ProvenanceNote / CreditsRecord (runtime shapes, not persisted)

```ts
type ProvenanceRecord = {
  layerKey: "latin1541" | "newtonLatin" | "newtonEnglish" | "modern";
  label: string;              // Requirements 4.7/4.8/4.9's fixed label text
  sourceId: string;
  what: string; rights: string; whereVerified: string;
  locator: string;
  disclosure: string | null;  // Assumption-10 text, only when sourceId === "original-2026"
};

type ProvenanceNote = {
  kind: "Documented" | "Translation note" | "Interpretation";
  text: string;
  isModernReading: boolean;
  sources: { id: string; what: string; rights: string; whereVerified: string }[];
};

type CreditsRecord = {
  imageId: string; file: string; title: string;
  credit: string; rightsStatus: string; role: "source-page" | "context";
  extraCaption: string | null;
  source: { id: string; what: string; rights: string; whereVerified: string };
};
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a
system — essentially, a formal statement about what the system should do. Properties serve as the bridge
between human-readable specifications and machine-verifiable correctness guarantees.*

All property tests use Node's built-in test runner (`node --test`) with hand-rolled generators (no external PBT
library, per `tech.md`'s zero-dependency rule) run for a minimum of 100 iterations each. Generators live in
`test/fixtures/gen-tablet.mjs` and `test/fixtures/gen-sources-md.mjs`.

### Property 1: Allow-list schema oracle equivalence

*For any* generated allow-list-shaped object (random id set, random presence/absence of the four required
fields, random duplicate ids), the Validator's `allow-list.mjs` check reports a Violation if and only if a
reference predicate (built directly from Requirement 1's rules, independent of the Validator's code) says the
object is invalid.

**Validates: Requirements 1.1, 1.2, 1.4, 1.6**

### Property 2: Allow-list text normalization equivalence

*For any* Steering_Table cell string and any combination of Markdown emphasis markers (`*...*`) and leading or
trailing whitespace added around it, the normalization function used by the Allow_List check strips the markers
and whitespace and reports equality with the unmodified cell text.

**Validates: Requirements 1.3**

### Property 3: Sources.md extraction fidelity

*For any* synthetically generated `sources.md`-shaped document with N passage sections (1 to 20) each containing
the four required Layer bullet lines with randomized text (including punctuation, diacritics, and internal
whitespace), `parseSourcesDoc` followed by `buildTabletData` produces exactly N passages, each with four
non-empty Layer texts that are character-for-character equal to the corresponding generated line.

**Validates: Requirements 2.2, 2.3, 2.4**

### Property 4: Data_Builder idempotence

*For any* valid generated `sources.md`-shaped document, running the build twice in a row produces byte-identical
`tablet.json` output both times.

**Validates: Requirements 2.5**

### Property 5: Data_Builder reports the exact missing item

*For any* valid generated `sources.md`-shaped document with one randomly chosen passage section or Layer line
removed, the Data_Builder exits with status 2 and its stderr names the removed passage number and/or Layer.

**Validates: Requirements 2.6**

### Property 6: Tablet-data shape and reference-integrity oracle equivalence

*For any* generated tablet-data-shaped object with zero or one injected faults drawn from {missing layer
`sourceId`, `sourceId` not present in a given Allow_List, missing image `credit`, missing image `rightsStatus`,
wrong-typed field, missing required field, out-of-range passage `number`, duplicate passage `number`, missing or
unrecognized Note `kind`}, the Validator reports a Violation for that exact fault and reports no Violation of
that rule when the fault is absent.

**Validates: Requirements 3.2, 3.3, 3.4, 4.1, 4.2, 7.7, 9.7**

### Property 7: Layer-to-source mapping invariant

*For any* passage and any Layer key, replacing that Layer's `sourceId` with any id other than the one the fixed
mapping assigns to that key (`latin1541`→`petreius-1541`, `newtonLatin`/`newtonEnglish`→`newton-keynes-28`,
`modern`→`original-2026`) produces a Violation, and the correct mapping never does.

**Validates: Requirements 3.5**

### Property 8: Source-specific role constraints

*For any* generated Layer, Note, or Image_Entry that cites `khunrath-1609`, the Validator reports a Violation
unless the citing element is an Image_Entry with `role: "context"`; *for any* generated Image_Entry that cites
`petreius-1541`, the Validator reports a Violation unless its `role` is `"source-page"`.

**Validates: Requirements 3.6, 3.7, 3.8**

### Property 9: Interpretation notes must cite the modern source

*For any* generated Note with `kind: "Interpretation"`, the Validator reports a Violation if and only if
`original-2026` is absent from that Note's `sourceIds`.

**Validates: Requirements 4.3**

### Property 10: Statement labels render as visible, assistive-tech-exposed text

*For any* generated Note, rendering it through the Provenance_Panel's note-rendering function produces a DOM
node whose `textContent` includes the Note's exact Statement_Label as real text (not as a CSS class, `aria-hidden`
node, or background image), independent of the Note's `kind`, `text`, or source list.

**Validates: Requirements 4.4, 6.2, 14.4**

### Property 11: Provenance_Model record completeness and traceability

*For any* generated tablet-data/allow-list pair and any of that tablet-data's valid passage numbers,
`getProvenance` returns exactly one record per Layer, and every record's `sourceId`, `what`, `rights`,
`whereVerified`, and `locator` match the corresponding values in the input data; rendering those records through
the Provenance_Panel's layer-entry function reproduces every one of those field values somewhere in the
rendered entry's `textContent`.

**Validates: Requirements 5.1, 5.2, 6.1**

### Property 12: Provenance_Model notes resolve every cited source

*For any* generated passage with Notes whose `sourceIds` arrays reference ids present in the given Allow_List,
`getProvenance`'s returned notes carry one resolved source record (with `what`/`rights`/`whereVerified`) for
every id in `sourceIds`, in the same order.

**Validates: Requirements 5.3**

### Property 13: Modern-rendering disclosure is attached exactly where expected

*For any* generated tablet-data/allow-list pair, a `ProvenanceRecord`'s `disclosure` field is non-null if and
only if that record's `sourceId` is `original-2026`.

**Validates: Requirements 5.4**

### Property 14: Invalid passage numbers always produce the ghost message and no records

*For any* value that is not an integer from 1 to 15 (negative numbers, zero, 16+, non-integers, strings,
`null`, `undefined`, `NaN`), `getProvenance` returns `records: []`, `notes: []`, and
`message: UNKNOWN_PASSAGE_MESSAGE` exactly.

**Validates: Requirements 5.5**

### Property 15: Pure-function determinism

*For any* generated valid input (tablet-data/allow-list pair and passage number for `getProvenance`; tablet-data
and images for `getCredits`; a fileset for `runAllChecks`), calling the function twice with the same input and
unchanged backing data returns deep-equal results both times, in the same order.

**Validates: Requirements 5.6, 8.8**

### Property 16: Deep-study mode controls exactly the rendered layer set

*For any* passage and boolean `deepStudy` flag, the Provenance_Panel renders exactly the three default Layer
entries (`latin1541`, `newtonEnglish`, `modern`) when `deepStudy` is false, and exactly those three plus
`newtonLatin` when `deepStudy` is true — never more, never fewer.

**Validates: Requirements 6.3**

### Property 17: whereVerified renders as a safe link only when URL-shaped

*For any* string used as a `whereVerified` value, the Provenance_Panel renders it inside an `<a>` element with
`rel="noopener noreferrer"` and that exact string as its visible text if and only if the string starts with
`http://` or `https://`; every other string is rendered as plain text with no anchor element.

**Validates: Requirements 6.4**

### Property 18: Credits_Model/Panel record completeness, traceability, and alt text

*For any* generated `images[]` array (0 to 20 entries, each with randomized but schema-valid fields and an
allow-listed `sourceId`), `getCredits` returns one record per entry carrying that entry's `title`, `credit`,
`rightsStatus`, `role`, and its Source's `what`/`rights`/`whereVerified`; rendering those records through the
Credits_Panel produces one visible entry per record, each with an `<img alt="...">` whose alt text contains both
the image's `title` and the Source's `what`.

**Validates: Requirements 7.1, 7.2, 7.3, 14.3**

### Property 19: Validator exit status tracks fixture validity

*For any* generated fileset that is constructed to satisfy every check (a "clean" fixture), `runAllChecks`
returns an empty list and the CLI exits 0; *for any* clean fixture with exactly one fault injected from the
fault families used in Properties 6, 7, 8, 9, 22, and 23, `runAllChecks` returns a non-empty list and the CLI
exits 2.

**Validates: Requirements 8.1, 8.2**

### Property 20: Stderr structure is Ghost_Error plus one line per violation

*For any* list of N generated Violations (N ≥ 0) returned by `runAllChecks` or by `decide`, the formatted stderr
output has the exact `GHOST_ERROR` string as its first line followed by exactly N further lines, each
containing that violation's `file`, `location`, and `message`, when N > 0, and is empty when N = 0.

**Validates: Requirements 8.3, 10.6**

### Property 21: Asset-file and Image_Entry correspondence

*For any* generated pair of (on-disk file list under `assets/`, `images[]` array), the Validator reports a
Violation for every file not named by some entry's `file`, a Violation for every entry whose `file` is absent
from disk, and a Violation for every pair of entries sharing an `id` or a `file` — and reports none of these when
the file list and the entries correspond one-to-one with no duplicates.

**Validates: Requirements 9.1, 9.2, 9.4**

### Property 22: Asset paths cannot escape `assets/`

*For any* generated `file` string (in-bounds relative paths, paths containing `..` segments, absolute paths,
paths outside `assets/`), the Validator reports an `assets.path` Violation if and only if the string is absolute,
contains a `..` segment (Requirement 9.3, even when the path would resolve back inside `assets/`), or resolves
to a location that is not inside `assets/`.

**Validates: Requirements 9.3**

### Property 23: The Validator never throws on malformed input

*For any* generated malformed tablet-data value (wrong top-level type, deeply nested wrong types, missing
required objects, unexpected `null`s in place of arrays/objects), calling `runAllChecks` completes and returns a
`Violation[]` without throwing an uncaught exception.

**Validates: Requirements 9.8**

### Property 24: Write_Guard allows anything outside `data/` and `assets/`

*For any* generated path string that, once resolved against the workspace root, falls outside both `data/` and
`assets/`, `decide` returns `{ exitCode: 0, stderr: "" }` regardless of the payload's `tool_input.text`.

**Validates: Requirements 10.2**

### Property 25: Write_Guard verdicts match the Validator on the same overlay content

*For any* generated proposed content for `data/tablet.json` or `data/rights-allowlist.json` (valid or with an
injected fault from the relevant fault family) combined with the real on-disk allow-list/assets, `decide`'s exit
code is 2 if and only if `runAllChecks` over the equivalent `createOverlaySource` would return a non-empty list,
and is 0 otherwise. Two deliberate differences: for `data/rights-allowlist.json` the guard runs only the
Allow_List checks (`allowlist.*` rules), and for `data/tablet.json` it ignores `assets.missing-file`, because
Assumption 7 lets the `images[]` entry be written before its file. The stderr text equals `formatReport` of the
same Violations.

**Validates: Requirements 10.3, 10.4**

### Property 26: Write_Guard asset-write mapping check

*For any* generated asset path and on-disk `tablet.json` fixture, `decide` returns exit code 0 if and only if
some `images[]` entry's `file` equals the written path and that entry's `sourceId` is present in the on-disk
Allow_List; otherwise it returns exit code 2.

**Validates: Requirements 10.5**

### Property 27: Write_Guard path normalization is equivalence-preserving

*For any* real on-disk path under `data/` or `assets/` and any generated traversal-equivalent spelling of that
same path (inserted `./`, `dir/../` segments, or a symlink resolving to it), `decide` returns the same exit code
and the same violation set as it does for the canonical spelling of that path.

**Validates: Requirements 10.8**

### Property 28: Write_Guard treats unparsable stdin as exit 1

*For any* generated byte string that is not valid JSON (truncated JSON, empty string, random bytes), `decide`
returns `{ exitCode: 1 }` with a non-empty stderr diagnostic.

**Validates: Requirements 10.9**

### Property 29: No data string is ever interpreted as markup

*For any* generated string containing HTML-special characters (`<`, `>`, `&`, quotes, a literal
`<script>...</script>` substring) placed into any field the Provenance_Panel or Credits_Panel renders, the
resulting DOM subtree's only occurrence of that string is as text (`textContent`/a text node), and the rendered
subtree contains no additional element the string could have introduced (e.g., no new `<script>` element, no
attribute injected by the string).

**Validates: Requirements 13.5**

## Error Handling

| Situation | Where | Behavior |
|---|---|---|
| Allow_List file absent, unreadable, or not valid JSON | Validator | One Violation naming `data/rights-allowlist.json`; all other checks still run against whatever did parse (tablet-data checks that need the allow-list treat it as `{sources: []}`, so every `sourceId` reference also fails — expected cascade, not a crash). |
| Tablet_Data absent, unreadable, or not valid JSON | Validator | One Violation naming `data/tablet.json`; CLI still exits 2 with the Ghost_Error first (Req 9.6). Downstream checks treat tablet-data as `{passages: [], images: []}`. |
| `research/sources.md` missing a passage section or Layer line | Data_Builder | CLI exits 2; stderr names the exact passage number and/or Layer key missing; no partial `tablet.json` is written (the builder writes to a temp file and renames on success only). |
| Any single malformed field deep in Tablet_Data (wrong type, unexpected `null`) | Validator | Each `checks/*.mjs` module wraps its own per-item logic in a defensive type/shape guard before reading nested fields, so one bad passage/image/note yields one Violation for that item and does not stop the remaining items from being checked (Req 9.8). |
| Write_Guard stdin is empty or not valid JSON | Write_Guard | Exit 1, stderr diagnostic, tool call proceeds unmodified per Assumption 11 (exit 1 does not block). |
| Write_Guard payload has no `tool_input.path` | Write_Guard | Exit 0, print nothing — a no-op hook invocation (e.g., for tool calls unrelated to writing a path). |
| Write_Guard sees a path that resolves (after `..`/symlink normalization) outside the workspace root entirely | Write_Guard | Treated the same as "outside `data/` and `assets/`" — exit 0 (the Validator's own `createFsSource` is what enforces root-containment for the Validator's *own* reads at Req 8.7; the hook does not need to re-derive that boundary beyond resolving the single candidate path). |
| An image's on-disk file is missing or fails to load in the browser | Credits_Panel / any image display | `<img onerror>` swaps in the fixed offline-asset ghost text in place of the image, credit caption stays visible (Req 7.8). |
| `getProvenance` called with an out-of-range or non-numeric passage argument | Provenance_Model | Returns the fixed unknown-passage ghost message and empty arrays — never throws (Req 5.5), so a caller (LUMINA or the panel) can always render *something*. |
| Hook script itself throws an uncaught exception | Both hooks | Each hook's CLI entry point wraps its `main()` in a top-level `try/catch`; on an unexpected throw it logs the error to stderr and exits 1 (never 0), so an internal bug fails safe toward "ask/allow-with-diagnostic" rather than silently allowing or wrongly blocking with exit 2's hard-deny semantics reserved for genuine Violations. |
| Test suite leaves stray files | Tests | Every test that needs a fileset creates it under `node:fs`'s `fs.mkdtempSync(os.tmpdir())`, never under the repo's real `data/`/`assets/`, and removes it in an `after`/`finally` hook (Req 15.10). |

## Testing Strategy

**Dual approach.** Unit/example tests cover concrete scenarios, fixed real-data facts, and UI/accessibility
structure that doesn't vary meaningfully with input. Property tests (Properties 1–29 above) cover the pure
logic — parsing, schema/reference-integrity checking, the two data models, and the two hook-decision functions —
across a wide generated input space. Both run under `node --test` with zero installed dependencies, per
`tech.md`.

**Property test mechanics.**
- Generators are small, hand-rolled functions in `test/fixtures/gen-tablet.mjs` and
  `test/fixtures/gen-sources-md.mjs` using `node:crypto`'s `randomInt`/`randomBytes` (seeded per-test-run via a
  printed seed, so a failure is reproducible by re-running with that seed logged in the failure output).
- Each property test runs a minimum of 100 iterations (a shared `repeat(100, fn)` helper in
  `test/fixtures/repeat.mjs`), and tags its `test()` description with the exact format
  **Feature: provenance-rights, Property N: <property title>** so failures are traceable back to this document.
- Oracle/reference predicates (Properties 1, 6) are written independently from the Validator's own code — a
  second, deliberately simple implementation of "is this allow-list/tablet-data object valid" — so the test does
  not just re-assert the implementation against itself.
- Fault-injection generators (Properties 6, 8, 9, 19, 21, 22) start from a generator that is proven "clean" (an
  explicit unit test asserts a clean-generated fixture always passes with zero Violations) and then apply exactly
  one randomized mutation from a known fault family, so a failing Violation can be attributed to that one fault.

**Unit/example tests cover (per Requirement, not exhaustively repeated from the prework):**
- The real repository's `data/rights-allowlist.json`, `data/tablet.json`, and `assets/` pass the Validator with
  exit 0 (Req 8.1, 15.5) — this is the one test that must keep passing for every other change in the repo.
- The real `research/sources.md` builds into exactly 15 passages (Req 2.2) matching the fixed per-passage,
  per-layer text and locators asserted literally (Req 2.3, 2.4, 3.1).
- Fixed label text for the four Layers (Req 4.7, 4.8, 4.9), the modern-reading Interpretation note (Req 4.6),
  and the two seeded images' extra caption sentences (Req 7.5, 7.6) and credit/rights text, asserted against the
  literal strings in Requirement 7.5/7.6/4.6.
- Missing-passage empty-state text (Req 6.5), keyboard reachability and focus order of both panels (Req 7.4,
  14.1, 14.8), landmark/heading accessible names (Req 14.2), `.kiro/hooks/*.json` shape/field/regex checks (Req
  11, 12), a static source-text scan of every file this spec authors for `innerHTML`/`eval`/network-URL
  literals/secrets (Req 13.1–13.4), and a `.gitignore` check that the two hook files are not excluded (Req 12.5).
- Write_Guard's eight concrete stdin-driven scenarios enumerated in Requirement 15.6 (one unit test per scenario,
  in addition to the generative Properties 24–28 covering the surrounding input space).
- A symlink-under-`assets/` fixture and an absent-Steering_Table fixture (edge cases identified in the prework as
  not worth generating, Req 9.9, 8.5).

**What's deliberately not property-tested:** visual contrast ratios, tap-target sizes, reduced-motion CSS, and
timing/performance budgets (Req 14.5–14.7, 10.11, 11.5) are fixed, non-input-varying design facts — covered by a
short manual/visual checklist referenced in the repo's PR template, not by `node --test`.
