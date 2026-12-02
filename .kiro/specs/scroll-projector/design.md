# Design Document

## Overview

The scroll-projector feature has three parts:

1. A build-time **Data_Builder** (`scripts/build-tablet-data.mjs`) that turns `research/sources.md` into
   a single static `data/tablet.json`, the only source of passage text the runtime app reads.
2. A **Scroll** — the parchment visual that unrolls on load and lays out all 15 passages in three
   aligned columns.
3. A **Projector** — select / reveal / enlarge / examine / compare interactions, backed by a DOM-free
   **Projector_State** module so its logic can be tested with `node --test` with no browser.

Everything that touches `document`/`window` lives in a thin rendering layer at the edge. Everything that
decides *what* should be shown is a pure function or a pure state machine, so the bulk of this feature's
correctness can be verified without a browser, per the project's zero-dependency `node --test` policy.

This design reserves two seams instead of implementing them: a `LUMINA_Extension_Point` container plus a
Projector_State event feed for the sibling `lumina-guide` spec, and a hardcoded, steering-doc-mirrored
allow-list check for the sibling `provenance-rights` spec's future validator.

## Architecture

```
index.html                      shell: CSP meta tag, Scroll + Projector containers, LUMINA + Credits
                                 containers, loads src/main.mjs as a module script

css/styles.css                  parchment, cinematic backdrop, layout, breakpoints, focus rings,
                                 prefers-reduced-motion rules, color custom properties

data/tablet.json                generated passage data (committed, read at runtime via fetch)

scripts/
  build-tablet-data.mjs         Data_Builder: research/sources.md -> data/tablet.json (dev-time only)

src/
  rights-allowlist.mjs          the 4 allow-listed ids, mirrored from the rights-allowlist steering doc
  projector-state.mjs           Projector_State: pure state machine, no DOM references
  mode-store.mjs                Everyday/Deep-study preference, storage injected for testability
  view-models.mjs               pure functions: tablet data + Projector_State -> render-ready objects
  colors.mjs                    body-text/background color pairs mirrored from styles.css, for contrast
                                 checks
  render.mjs                    the only module that touches document/window; paints view models,
                                 manages focus, wires keyboard handlers
  main.mjs                      wiring: fetch tablet.json, construct state/mode stores, initial render,
                                 event listeners, LUMINA_Extension_Point event bridge

tests/
  tablet-data.test.mjs          Requirement 1 & 2: data integrity, allow-list ids, verbatim source check
  projector-state.test.mjs      Requirement 4-8, 14: select/reveal/enlarge/examine/compare + properties
  view-models.test.mjs          Requirement 3, 5, 7, 8, 9, 13, 15: DOM-free render-shape checks
  security-static.test.mjs      Requirement 12: CSP tag, no eval, no innerHTML-of-passage-text, same-origin
  build-tablet-data.test.mjs    Requirement 1: Data_Builder determinism and failure-on-missing-field
```

Data flow for a typical interaction (select -> reveal -> enlarge):

```
render.mjs (click/keydown) --> projector-state.mjs.select(n) --> state changes, emits event
                                        |
                                        v
render.mjs subscriber --> view-models.mjs.hologramViewModel(tabletData, state) --> render.mjs paints DOM
                                        |
                                        v
                         same event also reaches LUMINA_Extension_Point listener (sibling spec)
```

## Components and Interfaces

### Data_Builder (`scripts/build-tablet-data.mjs`)

Reads `research/sources.md` as text, extracts:
- the 15 `### Passage N` sections and their four bullet fields (Latin petreius, Latin newton-keynes-28,
  English newton-keynes-28, Modern rendering),
- the 9 entries under "Verified differences between witnesses", mapped to passage numbers by the passage
  number stated at the start of each entry (`Passage 1` -> note on passage 1, etc; passage 3 receives two
  notes),
- the 3 entries under "Interpretations the app may offer",
- the manually authored `Source_Region` table (a small literal array in the script itself, since the
  1541 page has no printed passage breaks — see Assumption 3 in requirements.md).

Writes `data/tablet.json` matching the schema in **Data Models** below. Fails loudly (non-zero exit,
descriptive message, no partial file written) if any of the 15 passages is missing one of its four text
fields.

Determinism: the extraction is a pure text-to-object transform with no timestamps, random ids, or
locale-dependent formatting, so re-running it against an unchanged `research/sources.md` produces
byte-identical JSON (`JSON.stringify` with a fixed key order and 2-space indent).

### Projector_State (`src/projector-state.mjs`)

```js
// createProjectorState() -> {
//   getState(): State,
//   subscribe(listener): unsubscribe,
//   select(n), reveal(), enlarge(direction), examine(), compare(request)
// }
//
// State = {
//   selectedPassage: number | null,
//   revealed: boolean,
//   zoomLevel: number,            // index into ZOOM_STEPS, default = DEFAULT_ZOOM_INDEX
//   compare: null | {
//     mode: 'layers' | 'passages',
//     targets: [TargetA, TargetB]  // order as recorded, see compare symmetry note below
//   },
//   status: 'ok' | 'select-rejected' | 'reveal-rejected' | 'compare-incomplete'
// }
```

`ZOOM_STEPS` is a fixed array of at least 3 entries (e.g. `[1, 1.25, 1.5, 1.75, 2]`); `enlarge('in')` /
`enlarge('out')` move one index, clamped to `[0, ZOOM_STEPS.length - 1]`.

`select(n)`: if `Number.isInteger(n) && n >= 1 && n <= 15`, sets `selectedPassage = n`, resets
`zoomLevel` to `DEFAULT_ZOOM_INDEX`, sets `status = 'ok'`; otherwise state is unchanged except
`status = 'select-rejected'`.

`reveal()`: if `selectedPassage === null`, state is unchanged except `status = 'reveal-rejected'`;
otherwise `revealed = true`.

`compare(request)`: `request` is either `{ mode: 'layers', passage: n, layerA, layerB }` or
`{ mode: 'passages', layer, passageA, passageB }`. Compare symmetry is implemented by normalizing the two
targets into a canonical order (e.g. sort layer names alphabetically, or sort passage numbers
ascending) before storing them, so `compare({layerA:'latin', layerB:'english', ...})` and
`compare({layerA:'english', layerB:'latin', ...})` store the identical `targets` tuple. If fewer than two
distinct targets are resolvable, state is unchanged except `status = 'compare-incomplete'`.

`subscribe(listener)` registers a callback invoked with the new `State` after every action that changes
or attempts to change state (including rejections, so the LUMINA_Extension_Point can react to a rejected
compare or an out-of-range select without this spec defining the message text).

This module imports nothing from the DOM and does not reference `document` or `window`.

### mode-store (`src/mode-store.mjs`)

```js
// createModeStore(storage) -> { getMode(), setMode(mode) }
```

`storage` is injected (a `localStorage`-shaped object in production, a plain in-memory `Map`-backed
fake in tests), so persistence is testable without a browser. Defaults to `'everyday'` when storage has
no stored value.

### view-models (`src/view-models.mjs`)

Pure functions, each taking `(tabletData, state, mode)` or a subset, returning plain objects describing
what to render, with no DOM access:

- `scrollViewModel(tabletData)` — 15 passages, each with `{ latin, english, modern }` columns aligned by
  passage number (Requirement 3.4).
- `hologramViewModel(tabletData, state)` — the revealed passage's three layers (Requirement 5.3).
- `examineViewModel(tabletData, state, mode)` — layers + provenance + labelled translation notes +
  labelled interpretation (if any) + source region marked `approximate: true` (Requirement 7).
- `compareViewModel(tabletData, state)` — the two resolved Compare_Targets with provenance (Requirement
  8.5).
- `modeViewModel(tabletData, state, mode)` — which fields to include/exclude for Everyday vs Deep-study
  (Requirement 9.2-9.4).
- `creditsViewModel(tabletData)` — every Rights_Allowlist_Id actually referenced in `tabletData`, with
  citation and rights status, including khunrath-1609 even though it has no passage link (Requirement 15).

### render (`src/render.mjs`)

The only module allowed to touch `document`/`window`. Builds DOM nodes using `createElement` and
`textContent` (never `innerHTML` with passage-derived strings), sets `aria-label`/`role` attributes from
a small fixed label map, manages `tabindex`/focus-visible styling hooks, and reads
`window.matchMedia('(prefers-reduced-motion: reduce)')` once at startup, passing the boolean result into
the view-model/render calls rather than re-reading it ad hoc (keeps the reduced-motion decision testable
as a pure branch given a boolean).

### LUMINA_Extension_Point

`index.html` reserves `<section id="lumina-panel" aria-live="polite"></section>` inside the Projector
region. `main.mjs` exposes a single subscription point
(`projectorState.subscribe(stateChange => ...)`) that a future `lumina-guide` module can import and attach
its own rendering to; this spec leaves the container empty apart from an "About this guide" placeholder
line stating it is a mock, non-network guide (per `lumina-voice.md`), which the sibling spec will replace.

### Rights allow-list boundary

`src/rights-allowlist.mjs` exports `ALLOWED_SOURCE_IDS = ['petreius-1541', 'newton-keynes-28',
'khunrath-1609', 'original-2026']`, copied from the `rights-allowlist` steering document. The Data_Builder
and the data-integrity tests import this constant rather than inventing their own list. When the sibling
`provenance-rights` spec delivers `data/rights-allowlist.json` and `scripts/validate.mjs`, this constant
can be re-pointed to read from that file without changing any call site.

## Data Models

`data/tablet.json`:

```json
{
  "passages": [
    {
      "number": 1,
      "layers": {
        "latin":   { "text": "...", "provenance": { "sourceId": "petreius-1541",   "citation": "De Alchemia (Nuremberg: Johannes Petreius, 1541), p. 363", "rightsStatus": "Public domain" } },
        "english": { "text": "...", "provenance": { "sourceId": "newton-keynes-28", "citation": "Keynes MS 28, f. 2r-v (Chymistry of Isaac Newton, normalized)", "rightsStatus": "Public domain" } },
        "modern":  { "text": "...", "label": "Modern rendering (original to this project)", "provenance": { "sourceId": "original-2026", "citation": "this repo", "rightsStatus": "Ours" } }
      },
      "deepStudy": {
        "latinWitness": { "text": "...", "provenance": { "sourceId": "newton-keynes-28", "citation": "Keynes MS 28, f. 6r", "rightsStatus": "Public domain" } }
      },
      "sourceRegion": { "sourceId": "petreius-1541", "approximate": true, "xPct": 10, "yPct": 24, "widthPct": 80, "heightPct": 6 },
      "translationNotes": [
        { "text": "1541 reads \"Verum sine mendacio\"; Newton's Latin copy reads \"Verum est sine mendacio\".", "label": "Translation note" }
      ]
    }
  ],
  "interpretations": [
    { "id": "alchemical", "text": "...", "label": "Interpretation" },
    { "id": "cosmological", "text": "...", "label": "Interpretation" },
    { "id": "psychological", "text": "...", "label": "Interpretation", "modern": true }
  ],
  "images": [
    { "sourceId": "petreius-1541", "file": "assets/sources/tabula-smaragdina-petreius-1541.jpg", "credit": "Emerald Tablet, De Alchemia (1541), p. 363 — Wikimedia Commons, source e-rara / ZB Zurich", "rightsStatus": "Public domain" },
    { "sourceId": "khunrath-1609", "file": "assets/sources/khunrath-amphitheatrum-1609.jpg", "credit": "Heinrich Khunrath, Amphitheatrum sapientiae aeternae (1609), Houghton Library", "rightsStatus": "Public domain" }
  ]
}
```

Passage-to-translation-note mapping (derived from `research/sources.md` "Verified differences" list, in
source order): note 1 -> passage 1; note 2 and note 3 -> passage 3 (two notes); note 4 -> passage 6; note
5 -> passage 7; note 6 -> passage 11; note 7 -> passage 13; note 8 -> passage 15; note 9 -> passage 2.
Passages 4, 5, 8, 9, 10, 12, 14 have an empty `translationNotes` array — no documented difference is
recorded for them.

`Projector_State.State` and `mode-store` shapes are given under **Components and Interfaces** above.

## Error Handling

| Situation | Behavior |
|---|---|
| Data_Builder: a passage is missing a required field in `research/sources.md` | Script exits non-zero with a message naming the passage and field; `data/tablet.json` is not written (no partial file). |
| `select(n)` with `n` outside 1-15 or non-integer | Projector_State unchanged except `status = 'select-rejected'`; event still emitted so a LUMINA panel can react. |
| `reveal()` with no passage selected | Projector_State unchanged except `status = 'reveal-rejected'`. |
| `compare(request)` resolving to fewer than two targets | Projector_State unchanged except `status = 'compare-incomplete'`. |
| `fetch('data/tablet.json')` fails or the response is not valid JSON at startup | `main.mjs` renders a visible inline error state on the Scroll container (plain text, no fabricated content) and emits a `'data-load-error'` event; the exact wording a LUMINA panel shows for this (the "offline asset" ghost error) is the sibling `lumina-guide` spec's responsibility. |
| An image referenced in `images` fails to load (`<img>` `error` event) | `render.mjs` swaps in a text placeholder ("image unavailable") and emits an `'asset-error'` event with the `sourceId`; again, ghost-error wording is the sibling spec's responsibility. |
| A Rights_Allowlist_Id appears in `data/tablet.json` that is not in `ALLOWED_SOURCE_IDS` | The data-integrity test suite fails the build; this is caught at test time, not at runtime, since `data/tablet.json` is a checked-in static file produced by a trusted local Data_Builder. |

## Testing Strategy

All tests run under `node --test` with zero external dependencies, per `tech.md`. DOM-dependent behavior
(animation playback, focus rings, actual rendered contrast, responsive layout at real viewport sizes,
keyboard tab order, and timing-to-interactive) is explicitly out of reach for this suite and is called out
as not mechanically testable here; those are verified by manual/visual QA, not by `tests/*.test.mjs`.

### Example-based coverage (fixed inputs, Requirements 1-3, 5, 7-13, 15)

- `tablet-data.test.mjs`: exactly 15 passages; all four text fields non-empty per passage; every
  `Provenance.sourceId` is in `ALLOWED_SOURCE_IDS`; every Layer/witness text appears verbatim inside
  `research/sources.md` (a semantic substitute for round-trip testing, since this transform has no
  practical inverse — see design note below); all 9 translation notes present and attached to a passage
  number 1-15; all 3 interpretations labelled `"Interpretation"`, with the psychological entry flagged
  `modern: true`; every Modern layer label equals exactly `"Modern rendering (original to this project)"`.
- `view-models.test.mjs`: `scrollViewModel` returns 3 aligned layers per passage for all 15 passages;
  `hologramViewModel` includes exactly the 3 primary layers; `examineViewModel` includes provenance,
  labelled translation notes, a source region marked `approximate: true`, and an interpretation entry
  only for passages that have one; `modeViewModel` excludes `deepStudy.latinWitness` in Everyday mode and
  includes it in Deep-study mode; `creditsViewModel` lists all 4 ids referenced in the fixture data,
  including khunrath-1609.
- `projector-state.test.mjs` (example cases): reveal rejected with no selection; compare rejected with 0
  or 1 target; selecting a new passage while revealed updates the hologram target; selecting a new
  passage resets zoom to the default step; mode-store defaults to `'everyday'` with empty storage and
  round-trips a stored value through a second store instance sharing the same fake storage.
- `security-static.test.mjs`: `index.html` contains a `<meta http-equiv="Content-Security-Policy">` tag
  with no `*` or third-party origins in script/style/font/connect directives; no `.mjs`/`.js` file under
  `src/` contains the literal text `eval(` or `new Function(`; no file under `src/` assigns `innerHTML`
  with a variable (a regex check for `innerHTML\s*=\s*[a-zA-Z]`, as opposed to a literal string or absent
  entirely); no `src=`/`href=`/`url(` in `index.html`/`css/styles.css` points at an `http(s)://` origin
  other than none (everything is a relative path).
- `build-tablet-data.test.mjs`: running the Data_Builder against a deliberately truncated copy of
  `research/sources.md` (missing one passage's Modern rendering line) exits non-zero and does not write
  an output file to the test's temp directory.

Randomized correctness properties covering this logic are specified in their own section below
(**Correctness Properties**) and are implemented in `projector-state.test.mjs` and
`build-tablet-data.test.mjs`.

## Correctness Properties

Each property runs with a small seeded pseudo-random generator (a single `mulberry32`-style function
defined once in a test helper) so failures are reproducible without adding a dependency, iterating e.g.
100 times per property. No property-based-testing library is added; these are hand-rolled seeded loops
under `node --test`, per the project's zero-dependency policy.

### Property 1: Data_Builder determinism

**Validates: Requirements 1.9**

Running the Data_Builder twice against the same `research/sources.md` produces byte-identical
`data/tablet.json` output: `build(source) === build(source)` (byte-for-byte).

### Property 2: Selection stays in bounds

**Validates: Requirements 4.1, 4.2, 14.3**

For a random integer `n` in `[-50, 65]`, calling `select(n)` on a fresh Projector_State results in
`state.selectedPassage === (1 <= n <= 15 ? n : previousSelectedPassage)`, and `status` reflects `'ok'`
or `'select-rejected'` accordingly.

### Property 3: Zoom stays in bounds

**Validates: Requirements 6.2, 6.3**

For a random sequence of 1-30 `enlarge('in')` / `enlarge('out')` calls starting from the default zoom
index, `0 <= zoomLevel <= ZOOM_STEPS.length - 1` holds after every call, and repeating the same direction
past a bound leaves `zoomLevel` unchanged (clamped, not wrapped).

### Property 4: Compare is order-independent

**Validates: Requirements 8.4, 14.4**

For random valid `(A, B)` compare requests (two distinct layers of a random passage, or one random layer
across two distinct random passages), `compare({..., first: A, second: B}).targets` deep-equals
`compare({..., first: B, second: A}).targets` on two otherwise-identical Projector_State instances.

### Property 5: General state invariants hold under random action sequences

**Validates: Requirements 14.2**

For a random sequence of 1-50 calls drawn from `{select(randomInt), reveal(), enlarge('in'|'out'),
compare(random valid-or-invalid request)}`, after every call: `selectedPassage` is `null` or an integer
in `[1, 15]`; `zoomLevel` is within `ZOOM_STEPS` bounds; `compare` is either `null` or has exactly 2
targets; `status` is always one of the four defined enum values.

**Design note on round-trip testing**: the workflow guidance calls for a round-trip property whenever a
parser is introduced. The Data_Builder parses `research/sources.md` but there is no product requirement
to serialize `data/tablet.json` back into markdown, so a literal `parse(print(x)) == x` check would be
artificial. Property 1 (determinism) and the verbatim-text check in `tablet-data.test.mjs` together give
the equivalent guarantee the round-trip pattern is meant to provide here: the same input always yields the
same output, and every emitted string is traceable back to the one trusted source document.

## Accessibility and Responsive Notes (implementation guidance, not retestable without a browser)

- Every Select/Reveal/Enlarge/Examine/Compare control is a real `<button>` element (never a `div` with a
  click handler), so keyboard operability and focus come from the platform rather than custom code.
- `:focus-visible` styling is defined once in `css/styles.css` and applied to every interactive element;
  no control removes the outline without replacing it.
- `aria-label` values live in one small map in `render.mjs` so they can be grepped and reviewed in one
  place.
- `@media (prefers-reduced-motion: reduce)` disables the unroll animation and any projector-beam motion,
  switching directly to end states.
- A single CSS breakpoint (e.g. `max-width: 720px`) switches the three-column layer grid to a stacked
  single column; touch target sizing uses a shared `--touch-target-min: 44px` custom property applied to
  every button.
- Body text and background colors are defined as CSS custom properties and mirrored into `src/colors.mjs`
  so a contrast-ratio check can run in `node --test`; any future color change must update both and the
  test enforces at least a 4.5:1 ratio for the mirrored pairs.

## Extension Points Summary (for sibling specs)

- **lumina-guide**: subscribe to `projectorState.subscribe(...)`, render into `#lumina-panel`; this spec
  guarantees events fire for every select/reveal/enlarge/examine/compare attempt, including rejections.
- **provenance-rights**: once `data/rights-allowlist.json` and `scripts/validate.mjs` exist, swap the
  source of `ALLOWED_SOURCE_IDS` in `src/rights-allowlist.mjs` from the hardcoded array to that file; no
  other call site in this feature needs to change.
