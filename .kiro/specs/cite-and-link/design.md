# Design Document

## Overview

This feature adds two pure modules, one small injectable controller, and a thin DOM layer on top of the
existing projector and provenance panel. It does not change layout, selection, or reveal behavior (owned
by the scroll-projector spec). It adds:

1. **Deep links**: `#passage-N` in the URL opens that passage; selecting a passage updates the URL via an
   injectable Hash_Controller.
2. **Copy link**: a control in the existing toolbar that copies the absolute deep link.
3. **Citations**: a Citation block inside the existing provenance panel, in a Chicago-like or MLA-like
   layout, for all four layers of the selected passage, copyable to the clipboard.

Everything is deterministic and offline, built only from `data/tablet.json`, `data/rights-allowlist.json`,
fixed template tokens, a closed list of source constants, and `location.*` values passed in explicitly. No
date is ever generated; citations end with the literal placeholder `accessed [date]`.

## Architecture

```
location.hash ──► Hash_Controller ──► Projector (select, reveal)
      ▲         (hash-controller.mjs)        │
      │ pushState   (guard: fromHash)        │ subscribe(state)
      └── on select ◄──────────────┘         ▼
                                   render.mjs (stage, toolbar, status line)
                                      │                     │
                                      │ Copy link            ▼
                                      ▼            Provenance_Panel.show(n, {deepStudy})
                              clipboard.mjs                   │
                               copyText(win, text)            ▼
                                      ▲            Citation_Block (citation-model.mjs)
                                      └───────────────────────┘
```

- `src/projector/deep-link.mjs` — pure. Parses/formats `#passage-N` and builds a shareable URL.
- `src/projector/hash-controller.mjs` — new, extracted file (not inline in `main.mjs`). Exports
  `createHashController({ win, projector, onInvalid })`, fully injectable so it is testable with a fake
  `window`/`history`/`location` and a fake `projector`. `main.mjs` only constructs it and calls `attach()`.
- `src/shared/clipboard.mjs` — new, tiny pure-ish helper. Exports `copyText(win, text)`, shared by the
  toolbar's Copy link control (wired in `render.mjs`) and the citation block's Copy citation control.
- `src/provenance/citation-model.mjs` — pure. Builds the four-layer citation text for a passage in a
  given style, from `getProvenance()`'s records plus the deep link.
- `src/provenance/citation-block.mjs` — new, small DOM module (same pattern as `provenance-panel.mjs`):
  renders the style choice, the four citation lines, and the Copy citation control with `el()`. It does
  **not** render Copy link — that stays with the rest of the toolbar in `render.mjs`.
- `provenance-panel.mjs` gains an optional `{ citationBlock }` dependency (default: none), so existing
  panel tests keep passing unchanged.
- `render.mjs` / `main.mjs` wiring: read `baseUrl = location.origin + location.pathname + location.search`
  once at startup; pass it to the citation block and to the toolbar's Copy link control.

No new files touch `index.html`'s CSP meta tag; no network calls are added.

## Components and Interfaces

### `src/projector/deep-link.mjs` (pure, no DOM, no network, no mutation)

```js
export const PASSAGE_COUNT = 15; // re-exported from projector-state.mjs, not redefined

/**
 * @param {unknown} hash  e.g. "#passage-7", "", "#passage-0", 42, null
 * @returns {{kind:'passage', n:number} | {kind:'invalid'} | {kind:'none'}}
 */
export function parsePassageHash(hash) { /* ... */ }

/** @param {number} n 1..15 -> "#passage-7" */
export function formatPassageHash(n) { /* ... */ }

/** @param {string} baseUrl  e.g. location.origin + location.pathname + location.search
 *  @param {number} n
 *  @returns {string} baseUrl + formatPassageHash(n)
 */
export function formatDeepLink(baseUrl, n) { /* ... */ }
```

`parsePassageHash` returns `{kind:'none'}` only for `""`, `"#"`, `null`, `undefined`. Every other
non-string or non-matching value — including `"#passage-0"`, `"#passage-16"`, `"#passage-07"`,
`"#passage-+3"`, `"#passage-3x"`, `"#foo"`, numbers, objects — returns `{kind:'invalid'}`. The pattern is
strict: `/^#passage-([1-9][0-9]?)$/` followed by a numeric range check (1–15), so `"#passage-16"` and
leading zeros are rejected by construction, not by an extra branch. This is the one shape used
everywhere — the Hash_Controller, the tests, and the requirements glossary all name it
`parsePassageHash`; no other spelling is introduced.

### `src/projector/hash-controller.mjs` (new file — injectable, pure logic, DOM only through `win`)

```js
/**
 * @param {{win: Window, projector: Projector, onInvalid: () => void}} deps
 *   win must provide: location.hash (get), history.pushState, addEventListener, removeEventListener.
 *   projector must provide: select(n), reveal(), subscribe(fn), getState().
 * @returns {{attach: () => (() => void), handle: () => void}}
 */
export function createHashController({ win, projector, onInvalid }) { /* ... */ }
```

This replaces design's earlier inline sketch: the controller is its own tested module, not glue code
inside `main.mjs`.

**The duplicate-event bug and its fix.** `hashchange` and `popstate` both fire for the same
same-document navigation (e.g. the Back button), so a naive controller that remembers "the last hash it
handled" breaks this sequence: load `#passage-3` (handled hash recorded as `#passage-3`) → reader selects
passage 5 (`pushState` writes `#passage-5`, not routed through `handle`) → reader presses Back → the hash
becomes `#passage-3` again, but the controller's memory still says `#passage-3`, so it wrongly treats the
Back navigation as the duplicate event and ignores it, leaving the projector on 5 while the address bar
reads 3. The fix: **the dedup check compares the event's parsed hash against the Projector's *current*
`selectedPassage`, never against a remembered "last handled hash".**

```js
function handle() {
  const parsed = parsePassageHash(win.location.hash);
  if (parsed.kind === 'none') return;                 // Req 1.3 / 2.5: no-op, no message
  if (parsed.kind === 'invalid') { onInvalid(); return; }  // Req 1.4: Ghost_Message, selection untouched
  if (parsed.n === projector.getState().selectedPassage) return; // paired hashchange+popstate duplicate
  fromHash = true;
  try { projector.select(parsed.n); projector.reveal(); } finally { fromHash = false; }
}
```

With this rule, the first of the paired events (hash `#passage-3`, current selection `5`) sees a
mismatch and calls `select(3)`/`reveal()`; the projector's selection becomes `3`; the second paired event
(same hash `#passage-3`, current selection now `3`) sees a match and does nothing — no double call, and
no history written either way (Req 2.4, 2.6).

```js
let fromHash = false; // guard: true while a hash-driven select is in flight, so it is not written back

function onProjectorChange(state) {
  if (fromHash) return;
  if (state.lastAction !== 'select' || state.status !== 'ok' || state.selectedPassage === null) return;
  const next = formatPassageHash(state.selectedPassage);
  if (win.location.hash !== next) win.history.pushState(null, '', next);
}

function attach() {
  win.addEventListener('hashchange', handle);
  win.addEventListener('popstate', handle);
  const unsubscribe = projector.subscribe(onProjectorChange);
  handle(); // on load
  return () => { win.removeEventListener('hashchange', handle); win.removeEventListener('popstate', handle); unsubscribe(); };
}
```

`history.pushState` is used instead of `location.hash =`, so the browser does not jump scroll position
(Req 2.3); the existing `projector.subscribe` → `render.mjs` → `bringStageIntoView` path already manages
focus/scroll deliberately for `reveal`, and a hash-driven select also calls `reveal()`, so that existing
focus-management code runs unchanged.

**Back to an empty-hash entry** (Req 2.5): `parsed.kind === 'none'` returns immediately — the selection
is left exactly as it was (it does not revert to "none"). This is a documented limitation, not a bug:
the controller only ever reacts to a hash that names a passage.

`main.mjs` wires this with:

```js
createHashController({
  win: window,
  projector,
  onInvalid: () => { nodes.status.textContent = UNKNOWN_PASSAGE; nodes.status.classList.add('is-ghost'); },
}).attach();
```

### `src/shared/clipboard.mjs` (new file — small, injectable, no global `navigator` read)

```js
/**
 * @param {Window} win  must provide win.navigator (clipboard may be absent)
 * @param {string} text
 * @returns {Promise<{ok: boolean}>}  never rejects
 */
export async function copyText(win, text) { /* ... */ }
```

Tries `win.navigator?.clipboard?.writeText(text)`; resolves `{ok:true}` on success and `{ok:false}` on
any missing API or rejected promise (never throws). Both Copy controls call this one function and branch
on `ok` themselves, so the clipboard-missing/clipboard-rejects path is exercised once, in a unit test with
a fake `navigator`, instead of twice in integration-style DOM tests.

### Copy link (toolbar control, wired in `render.mjs` — no new file)

`createShelfUI` builds one more control with `el()` inside the existing `.toolbar` (`index.html`'s
`<div class="toolbar">` gains a `tool-group link` host at runtime, next to `.actions`), following the
same construction pattern as the other toolbar buttons:

```js
const copyLinkBtn = el('button', { attrs: { type: 'button', class: 'btn btn-icon', 'aria-describedby': 'copy-link-reason' } }, ['Copy link']);
const copyLinkReason = el('span', { attrs: { id: 'copy-link-reason', class: 'visually-hidden' }, text: 'Select a passage first' });
const copyLinkFallback = el('input', { attrs: { type: 'text', readonly: '', class: 'copy-fallback', hidden: '' } });
```

On activation (Req 3.2–3.4):

```js
copyLinkBtn.addEventListener('click', async () => {
  if (state.selectedPassage === null) return; // also disabled + aria-describedby when nothing selected
  const link = formatDeepLink(baseUrl, state.selectedPassage);
  const { ok } = await copyText(win, link);
  if (ok) { announce('Link copied'); return; }
  copyLinkFallback.value = link;
  copyLinkFallback.hidden = false;
  copyLinkFallback.focus();
  copyLinkFallback.select();
  announce('Copy the link from the box');
});
```

`copyLinkBtn.disabled` and the live `aria-describedby` text track `projector.subscribe`'s state exactly
like the existing Reveal/Examine/Compare buttons already do (same `body[data-selection="none"]` pattern
in `styles/library.css`), so Req 3.4 reuses the existing disabled-button convention rather than inventing
a new one.

### `src/provenance/citation-model.mjs` (pure, no DOM, no network, no mutation)

```js
export const CITATION_STYLES = Object.freeze(['chicago', 'mla']);

// Structural words and punctuation only — never a proper noun, date, or fact from research/sources.md.
// Closed and exported so the provenance check (below) and its tests can enumerate every one.
export const TEMPLATE_TOKENS = Object.freeze([
  '1541 Latin', 'English translation', 'Latin copy', 'Modern rendering (original to this project)',
  'in', 'p.', 'f.', 'ed.', 'normalized text', 'accessed [date]',
  // punctuation / connector tokens (also the split points used by the provenance check):
  ', ', '. ', ': ', ' (', ')', '"',
]);

// The 11 verbatim strings named in the requirements glossary, each checked against
// research/sources.md by a dedicated test (Req 5.4). This array is NOT extended with
// "Isaac Newton" — see the note on Source_Fields below.
export const SOURCE_CONSTANTS = Object.freeze([
  'Nuremberg', 'Johannes Petreius', '1541', 'De Alchemia', 'Tabula Smaragdina',
  'Keynes MS 28', "King's College Library, Cambridge",
  'The Chymistry of Isaac Newton', 'William R. Newman', 'Indiana University', '2010',
]);

/**
 * @param {number} passageNumber 1..15
 * @param {'chicago'|'mla'} style
 * @param {{tabletData: object, allowList: object, deepLink: string}} ctx
 *   deepLink = formatDeepLink(baseUrl, passageNumber), built by the caller.
 * @returns {{style, lines: Array<{layerKey: 'latin1541'|'newtonEnglish'|'newtonLatin'|'modern', text: string}>, text: string}
 *          | {style, lines: [], message: string}}
 */
export function buildCitation(passageNumber, style, ctx) { /* ... */ }
```

`buildCitation` calls `getProvenance(tabletData, allowList, passageNumber)` (existing
`provenance-model.mjs`) to get each layer's `sourceId`, `locator`, `whereVerified`, `what`, in the
canonical order `latin1541, newtonEnglish, newtonLatin, modern` (Req 4.1 — the citation module's own
required order, distinct from `provenance-model.mjs`'s default-panel order). If `passageNumber` is not an
integer 1–15, or `getProvenance` returns its `message`, `buildCitation` returns `{style, lines: [],
message: UNKNOWN_PASSAGE}`. `text` is the four `lines[].text` joined with blank lines, for the
clipboard/textarea fallback.

**Where "Isaac Newton" comes from.** Req 4.4 requires the author name "Isaac Newton" in the two Newton
entries, but the requirements glossary's `SOURCE_CONSTANTS` list (11 strings) does not include it — Req
4.4 itself gives the derivation rule instead: *"The author name 'Isaac Newton' maps to the `what` field
of `newton-keynes-28`."* `buildCitation` therefore treats `'Isaac Newton'` as a **Source_Field**, not a
Template_Token or a 12th Source_Constant: it is a fixed string internally, and the provenance check
(below) verifies it is a substring of `getProvenance(...)`'s `newton-keynes-28` record's `what` text
(`"Isaac Newton's English translation and his Latin copy, ..."`) rather than requiring an exact-array
membership check. This keeps `SOURCE_CONSTANTS` identical to the glossary (so the "every constant occurs
verbatim in `research/sources.md`" test stays meaningful) while still tying the author name to the data,
per Req 4.4.

**Example — passage 1, built only from real facts already in the allow-list / `tablet.json`. Exact
punctuation and ordering is an implementation detail decided during the task; these two layouts are
simplified Chicago-like and MLA-like, not a claim of full citation-style compliance. The deep link below
is a placeholder (`https://<host>/<path>#passage-1`) standing in for the page's real absolute URL at
runtime. Neither layout uses "trans.", "translator", or "edited by" (Req 5.3); "ed." is a Template_Token
and is allowed.**

Chicago-like:
```
1541 Latin. Tabula Smaragdina, in De Alchemia (Nuremberg: Johannes Petreius, 1541), p. 363. Accessed [date].

Isaac Newton, English translation, Keynes MS 28, King's College Library, Cambridge, f. 2r–v. The
Chymistry of Isaac Newton, ed. William R. Newman, Indiana University, 2010, normalized text. Accessed
[date]. http://purl.dlib.indiana.edu/iudl/newton/ALCH00017.

Isaac Newton, Latin copy, Keynes MS 28, King's College Library, Cambridge, f. 6r. The Chymistry of Isaac
Newton, ed. William R. Newman, Indiana University, 2010, normalized text. Accessed [date].
http://purl.dlib.indiana.edu/iudl/newton/ALCH00017.

Modern rendering (original to this project). The Sovereign Library: First Working Shelf, Loving Grace
Technologies, 2026. https://<host>/<path>#passage-1.
```

MLA-like:
```
"1541 Latin." Tabula Smaragdina. De Alchemia, Johannes Petreius, 1541, p. 363. Accessed [date].

"English translation." Isaac Newton. Keynes MS 28, King's College Library, Cambridge, f. 2r–v. The
Chymistry of Isaac Newton, ed. William R. Newman, Indiana University, 2010, normalized text. Accessed
[date]. http://purl.dlib.indiana.edu/iudl/newton/ALCH00017.

"Latin copy." Isaac Newton. Keynes MS 28, King's College Library, Cambridge, f. 6r. The Chymistry of
Isaac Newton, ed. William R. Newman, Indiana University, 2010, normalized text. Accessed [date].
http://purl.dlib.indiana.edu/iudl/newton/ALCH00017.

"Modern rendering (original to this project)." The Sovereign Library: First Working Shelf, Loving Grace
Technologies, 2026, https://<host>/<path>#passage-1.
```

The 1541 Latin entry carries no URL (Req 4.3); both Newton entries carry the one `newton-keynes-28`
`whereVerified` purl URL (Req 4.4); the modern entry ends with the passage's own deep link (Req 4.5). The
Latin 1541 layer in `data/tablet.json` is itself a transcription made for this project (documented
elsewhere, in the provenance panel's own disclosure) — citing the printed 1541 witness here, not that
transcription, is intentional and out of scope for this feature.

**Provenance-check algorithm** (implements Req 5.4, and Property 3 below). Locators (`p. 363`,
`f. 2r–v`, `f. 6r`), the Newton `whereVerified` URL, and the passage's deep link all contain characters
(spaces, slashes, en-dashes) that would otherwise be split apart by the naive tokenizer, so the check
protects them first:

1. For a given passage and style, compute the expected locator strings, the expected `whereVerified` URL,
   and the expected deep link from `getProvenance(...)` and `formatDeepLink(...)` directly (not from the
   citation text).
2. In `buildCitation(...).text`, replace each occurrence of those three kinds of value with a unique
   placeholder, longest-match first, and record which expected value each placeholder stands for — this
   both protects them from the split in step 3 and proves they are exactly the data value, not a
   look-alike.
3. Split what remains on the punctuation/connector tokens in `TEMPLATE_TOKENS`.
4. Every non-empty fragment must be a placeholder from step 2, a literal `TEMPLATE_TOKENS` entry, a
   literal `SOURCE_CONSTANTS` entry, a Project_Field (`"The Sovereign Library: First Working Shelf"`,
   `"Loving Grace Technologies"`, `"2026"`), or — for `"Isaac Newton"` only — a value asserted to be a
   substring of the `newton-keynes-28` record's `what` field. Any other fragment fails the test, which
   prints the offending fragment, passage number, and style.
5. A negative test feeds the checker a fabricated citation string containing an unlisted phrase (e.g.
   `"Steele and Singer 1928"`) and asserts the checker rejects it, so the check is proven to have teeth,
   not just that real output happens to pass.
6. A separate test asserts every `SOURCE_CONSTANTS` entry occurs verbatim in `research/sources.md`, so
   the closed list cannot silently drift from the cited sources. It also asserts no citation fragment,
   for any passage or style, contains `"Khunrath"`, `"khunrath-1609"`, or `"Hortulanus"` (Req 4.9).

### `src/provenance/citation-block.mjs` (DOM, built with `el()` only — new file)

```js
/**
 * @param {{tabletData, allowList, baseUrl, announce: (msg:string)=>void, win: Window}} deps
 * @returns {{element: HTMLElement, show: (passageNumber:number)=>void}}
 */
export function createCitationBlock(deps) { /* ... */ }
```

Renders: a style radio/select (`chicago`/`mla`, starting at `chicago`, never read from or written to
`localStorage`/`sessionStorage`/cookies/URL — Req 5.1), the four `<p>` lines from `buildCitation`, and a
Copy citation `<button>`. On style change it re-renders from `buildCitation(currentPassage, newStyle,
ctx)` only — it does not call `getProvenance` again or depend on `modeStore`, so content is identical in
both reading modes (Req 4.7, 6.1). Clipboard: calls the shared `copyText(deps.win, text)`; on `ok: true`,
`deps.announce('Citation copied')`; otherwise it reveals a hidden `<textarea readonly>` containing
`text`, calls `.select()` on it, moves focus to it, and announces `'Copy the citation from the box'`.
Copy link (Req 3) follows the identical `copyText` pattern but lives in `render.mjs`'s toolbar, not here
(see above) — the two controls share the helper, not a DOM component.

`provenance-panel.mjs`'s `createProvenancePanel(container, data, { citationBlock } = {})` gains one new,
*optional* dependency, defaulting to `undefined`/none so every existing call site and test that does not
pass it keeps working unchanged:

```js
function show(passageNumber, { deepStudy = false } = {}) {
  // ...existing layer-list / notes rendering, unchanged...
  if (citationBlock) citationBlock.show(passageNumber); // appears in both reading modes (Req 6.1)
  if (deepStudy) nodes.push(renderCitations(allowList)); // existing, unrelated full source-list block
}
```

`main.mjs` constructs `createCitationBlock` once at startup and passes it into
`createProvenancePanel(null, { tabletData, allowList }, { citationBlock })`, mounting it the same way
`provenancePanel` is already wired into `render.mjs`.

## Data Models

No new persisted or JSON data shapes are introduced; this feature only reads the existing
`data/tablet.json` (`passage.layers.<key>.locator`) and `data/rights-allowlist.json`
(`sources[].what/rights/whereVerified`) through the existing `getProvenance`/`resolveSource`. The new
in-memory shapes, all produced by the pure modules above, are:

```ts
// deep-link.mjs
type HashParse =
  | { kind: 'passage'; n: number }   // n is an integer 1..15
  | { kind: 'invalid' }
  | { kind: 'none' };                // "", "#", null, undefined

// citation-model.mjs
type CitationLine = {
  layerKey: 'latin1541' | 'newtonEnglish' | 'newtonLatin' | 'modern';
  text: string;                      // one fully-formed citation entry, ending in
                                      // "accessed [date]" for non-modern layers
};
type CitationResult =
  | { style: 'chicago' | 'mla'; lines: CitationLine[]; text: string }       // success: lines.length === 4
  | { style: 'chicago' | 'mla'; lines: []; message: string };              // failure: message === UNKNOWN_PASSAGE

// clipboard.mjs
type CopyResult = { ok: boolean };
```

`CITATION_STYLES`, `TEMPLATE_TOKENS`, and `SOURCE_CONSTANTS` (shown under Components and Interfaces) are
the only new exported constants; all are frozen arrays of strings, never mutated at runtime.

## Error Handling

- Invalid hash on load, `hashchange`, or `popstate`: selection untouched, `onInvalid()` sets
  `nodes.status.textContent = UNKNOWN_PASSAGE` via the existing `is-ghost` status pattern already used
  for `select-rejected` (see `render.mjs` `updateStatus`) — reused, not duplicated.
- `buildCitation` on an out-of-range/non-integer passage number: returns the Ghost_Message and no lines;
  `citation-block.mjs` never calls this with a bad number in practice (the panel only shows when a
  passage is selected), but the pure function still defends itself for direct tests.
- Clipboard failures (missing API, permission rejection, insecure context): `copyText` resolves
  `{ok:false}` instead of throwing; both Copy controls fall back to a visible, labelled, read-only,
  pre-selected field, per Req 3.3 and 6.4.
- Asset/network errors are out of scope for this feature (unchanged `OFFLINE_ASSET` path in `main.mjs`).

## Accessibility

- Style choice and both Copy controls are real `<button>`/`<input type=radio>` elements: visible text
  label, native accessible name, default browser focus ring preserved (no `outline: none`), reachable by
  Tab, activatable by Enter/Space.
- The fallback textarea/input is itself focusable and labelled (`aria-label` or `<label for>`), and
  receives focus when shown, so a screen-reader user lands on exactly the text to copy.
- Status messages ("Link copied", "Citation copied", the two fallback prompts, and the Ghost_Message) go
  through the existing `role="status"` / `aria-live="polite"` region in `render.mjs` (`nodes.status`) —
  no new live region is created.
- Citation text uses the page's existing serif stack and body-text color, which already meets the
  project's 4.5:1 contrast baseline; no new colors are introduced.
- Reduced motion: the citation block and Copy link have no transition of their own; style switching
  replaces text nodes only, matching the pattern used elsewhere in `render.mjs`.
- 375px layout: the style control, Copy citation, and Copy link stack in a narrow single column with
  ≥44px touch targets, following the same CSS pattern as the existing toolbar and compare form fields.
  CSS for the citation block and the Copy link control is added to `styles/library.css` (not
  `styles/provenance.css`), alongside the existing `.toolbar` rules and the existing `.citation-list`
  rules that already live there, so both new controls follow conventions already established in that
  file.

## Testing Strategy

**Baseline:** run `node --test` before writing any new code and record the result in task 1 of
`tasks.md` as the starting point ("baseline: run in task 1") — every existing test must already pass
before this feature adds anything.

All tests are `node:test`, zero dependencies: plain `for` loops over all 15 passages and both styles (no
property-testing library), per the project's tech steering.

- **Unit/example tests**: `parsePassageHash` on each listed invalid shape from Req 1.4; empty-hash no-op
  (Req 1.3); `formatDeepLink` string composition; default style is Chicago and nothing is written to
  storage (Req 5.1); accessible-name/label assertions on rendered controls (Req 6.2).
- **Clipboard tests** (Req 3.2–3.4, 6.3–6.4): `copyText(win, text)` against a fake `win.navigator` —
  clipboard present and resolves (`{ok:true}`), clipboard absent (`{ok:false}`), clipboard present but
  `writeText` rejects (`{ok:false}`, no throw). Then one test each for Copy link's and Copy citation's
  click handlers wired to a fake `copyText`-equivalent (fake `win`), asserting the status text and the
  fallback field's visibility/selection/focus for both the success and failure paths, and that Copy link
  is disabled with its `aria-describedby` reason present when nothing is selected.
- **Hash-controller tests** (Req 1.1, 1.2, 1.4, 2.1–2.6): construct `createHashController` against a
  fake `projector` (`{select, reveal, subscribe, getState}` spies, with `getState().selectedPassage`
  settable by the test) and a fake `win` (`{location, history, addEventListener, removeEventListener}`),
  and drive it directly — no real browser or `jsdom` needed because the controller's logic is pure
  enough to isolate this way. Explicitly covers the duplicate-event bug fix: simulate load `#passage-3`,
  a UI-driven `select(5)` (not through `handle`), then a second `handle()` call with hash `#passage-3`
  again (the Back scenario), and assert `select` is called with `3` the first time and not called again
  the second time it would have been wrongly deduped by hash alone.
- **Provenance check** (Req 4.2–4.9, 5.3, 5.4): for all 15 passages and both styles, run the
  provenance-check algorithm described above; include the negative test with an injected unlisted
  phrase, and the test asserting every `SOURCE_CONSTANTS` entry occurs verbatim in
  `research/sources.md`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a
system. Properties serve as the bridge between human-readable specifications and machine-verifiable
correctness guarantees.*

### Property 1: Deep-link round trip

For any passage number N from 1 to 15, `parsePassageHash(formatPassageHash(N))` returns
`{kind:'passage', n:N}`, and for any non-passage value (including `""`, non-string input, and
out-of-range or malformed strings such as `#passage-0`, `#passage-16`, `#passage-07`, `#passage-+3`,
`#passage-3x`), `parsePassageHash` never returns a passage kind.

**Validates: Requirements 1.5**

### Property 2: Hash navigation selects exactly once per actual change, and never writes the hash back

For any sequence of `hashchange`/`popstate` events and any current `selectedPassage` value, when the
Hash_Controller's `handle()` is called with a hash of the form `#passage-N` where `N` differs from the
current `selectedPassage`, it calls `select(N)` then `reveal()` exactly once and makes no
`history.pushState` call; when `handle()` is called again with the same hash after the Projector's
`selectedPassage` is already `N` (the paired duplicate event, or a repeat Back/Forward to an
already-current entry), it makes no further Projector call at all.

**Validates: Requirements 1.1, 1.2, 1.4, 2.1, 2.2, 2.4, 2.6**

### Property 3: Empty or unchanged hash is a true no-op

For any hash that `parsePassageHash` classifies as `{kind:'none'}` (on load, on `hashchange`, or on a
Back/Forward navigation to a history entry with an empty hash), the Hash_Controller leaves the current
selection unchanged, makes no Projector call, writes no history entry, and shows no status message.

**Validates: Requirements 1.3, 2.5**

### Property 4: Every citation fragment is provenanced

For all 15 passages and both Styles, every fragment of `buildCitation(...).text` — after protecting
locators, the Newton URL, and the deep link, then splitting on the fixed punctuation/connector tokens —
is either a protected value matching the data exactly, a literal `TEMPLATE_TOKENS` entry, a literal
`SOURCE_CONSTANTS` entry, a Project_Field, or (only for the author name) a substring of the
`newton-keynes-28` record's `what` field; and no fragment of any entry contains `"Khunrath"` or
`"Hortulanus"`.

**Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.9, 5.3, 5.4**

### Property 5: Citation content is independent of reading mode and depends only on its declared inputs

For any passage number N from 1 to 15, any Style, and any base URL, `buildCitation(N, style, {...,
deepLink})` returns the same `lines` and `text` regardless of which reading mode (everyday or
deep-study) the caller is in, since reading mode is never one of its parameters.

**Validates: Requirements 4.7, 6.1**

### Property 6: Out-of-range passage numbers are rejected uniformly

For any value that is not an integer from 1 to 15 (including non-integers, negative numbers, 0, 16, and
non-numeric values), `buildCitation` returns `lines: []` and the Ghost_Message, for both Styles.

**Validates: Requirements 4.8**
