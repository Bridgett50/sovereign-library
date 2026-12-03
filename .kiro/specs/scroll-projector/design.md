> Dec 2, 2026 update: the `newtonLatin` and `newtonEnglish` layers described below were replaced by one `newtonNote` layer (our own summary of Keynes MS 28 plus a link to the Indiana folio), because the Indiana University transcription may not be republished. The shipped data has three layers.

# Design Document

## Overview

> **Reconciliation note (implementation).** The sibling `provenance-rights` spec landed first. Its
> `data/tablet.json` shape and its Data_Builder `scripts/build-data.mjs` are canonical, and this spec
> reuses them rather than defining a second builder or schema. This document was updated to match:
> file paths, the Data Models section, and the allow-list boundary below describe what was built.

The scroll-projector feature has three parts:

1. **Tablet data** from the canonical Data_Builder (`scripts/build-data.mjs`, owned by
   `provenance-rights`), extended by this spec to also emit each passage's `plainSense`, a
   passage-specific Interpretation note, and an approximate `sourceRegion` on the 1541 page.
2. A **Scroll**: the parchment visual (deckled edges, wooden rollers) that unrolls on load and lays
   out all 15 passages in three aligned columns.
3. A **Projector**: select / reveal / enlarge / examine / compare interactions, backed by a DOM-free
   **Projector_State** module so its logic can be tested with `node --test` with no browser.

Everything that touches `document`/`window` lives in a thin rendering layer at the edge. Everything that
decides *what* should be shown is a pure function or a pure state machine.

This design reserves one seam for the sibling `lumina-guide` spec: the `#lumina-mount` container plus a
Projector_State event feed (`src/projector/lumina-bridge.mjs`). The rights boundary is the
`provenance-rights` allow-list file `data/rights-allowlist.json` and `scripts/validate.mjs`.

## Architecture

```
index.html                      shell: CSP meta tag, Scroll + Projector containers, #lumina-mount,
                                 Credits button, atmosphere (Khunrath) host; loads src/main.mjs
favicon.svg                     original-2026 emerald icon

styles/provenance.css           (provenance-rights) panel + credits styles
styles/library.css              night library, parchment scroll, rollers, projector beam, hologram,
                                 layout, single 720px breakpoint, focus rings, reduced-motion rules,
                                 color custom properties

data/tablet.json                canonical generated data (committed, read at runtime via fetch)
data/rights-allowlist.json      canonical allow-list (provenance-rights)

scripts/build-data.mjs          canonical Data_Builder (provenance-rights), extended by this spec

src/
  main.mjs                      wiring: load data, construct state/mode stores, render, credits,
                                 atmosphere image, LUMINA bridge
  provenance/, credits/, shared/  (provenance-rights) models, panels, el() helper, ghost messages;
                                 mount.mjs also exports loadShelfData(), the page's only fetch
  projector/
    projector-state.mjs         Projector_State: pure state machine, no DOM references
    mode-store.mjs              Everyday/Deep-study preference, storage injected
    view-models.mjs             pure functions: tablet data + allow-list + state + mode -> render objects
    colors.mjs                  text/background color pairs mirrored from library.css, contrast maths
    render.mjs                  the only projector module that touches document/window
    lumina-bridge.mjs           LUMINA_Extension_Point: shelfReady promise + DOM events on #lumina-mount

test/                           (node --test default discovery directory)
  tablet-data.test.mjs          Requirement 1 & 2: data integrity, allow-list ids, verbatim source check
  build-data-*.test.mjs         Data_Builder fidelity, idempotence (Property 1), missing-field failure,
                                 real build incl. plainSense / passage Interpretation / sourceRegion
  projector-state.test.mjs      Requirements 4-8, 14: examples + Properties 2-5
  mode-store.test.mjs           Requirement 9.1, 9.5
  view-models.test.mjs          Requirements 3, 5, 7, 8, 9, 15
  projector-colors.test.mjs     Requirement 10.5
  projector-page.test.mjs       Requirements 3, 10-13 (static page/CSS checks)
  security-scan.test.mjs        (provenance-rights) Requirement 12: CSP, no eval/innerHTML, same-origin
```

Data flow for a typical interaction (select -> reveal -> enlarge):

```
render.mjs (click/keydown) --> projector-state.mjs.select(n) --> state changes, notifies subscribers
                                        |
                                        v
render.mjs subscriber --> view-models.mjs.hologramViewModel(tabletData, state, mode) --> paints DOM
                                        |
                                        v
                 main.mjs subscriber --> "shelf:state" event on #lumina-mount (lumina-guide)
```

## Components and Interfaces

### Data_Builder (`scripts/build-data.mjs`, canonical)

Owned by `provenance-rights`; reads `research/sources.md` and writes `data/tablet.json` atomically
(temp file + rename), exiting 2 with a message naming the passage and layer when a required field is
missing. This spec extends it, keeping its tests green, to:

- parse each passage's `- Plain sense (original-2026):` line into `plainSense`
  (`{ text, sourceId: "original-2026", locator: "this project, 2026" }`);
- parse each passage's `- Interpretation (original-2026):` line into a passage-specific note
  `{ id: "p<N>-interp-passage", kind: "Interpretation", sourceIds: ["original-2026"] }`, placed after
  the Documented/Translation notes and before the three tablet-level Interpretations;
- emit a hand-authored, approximate `sourceRegion` per passage from the literal `SOURCE_REGIONS`
  table (percent boxes on `assets/sources/tabula-smaragdina-petreius-1541.jpg`, checked against the
  printed lines; Assumption 3).

Both new lines are optional: a passage without them still builds (the fixtures in the
provenance-rights tests omit them). Determinism is unchanged: `JSON.stringify(data, null, 2)` with a
fixed key order and no timestamps.

### Projector_State (`src/projector/projector-state.mjs`)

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
//   view: 'none' | 'hologram' | 'examine' | 'compare',
//   status: 'ok' | 'select-rejected' | 'reveal-rejected' | 'examine-rejected' | 'compare-incomplete',
//   lastAction: 'init' | 'select' | 'reveal' | 'enlarge' | 'examine' | 'compare'
// }
```

`ZOOM_STEPS` is the fixed array `[1, 1.25, 1.5, 1.85, 2.25]`; `enlarge('in')` /
`enlarge('out')` move one index, clamped to `[0, ZOOM_STEPS.length - 1]`.

`select(n)`: if `Number.isInteger(n) && n >= 1 && n <= 15`, sets `selectedPassage = n`, resets
`zoomLevel` to `DEFAULT_ZOOM_INDEX` when the passage changes, sets `status = 'ok'`; otherwise state is unchanged except
`status = 'select-rejected'`.

`reveal()`: if `selectedPassage === null`, state is unchanged except `status = 'reveal-rejected'`;
otherwise `revealed = true` and `view = 'hologram'`. `examine()` mirrors it (`view = 'examine'`,
`'examine-rejected'` with no selection).

`compare(request)`: `request` is either `{ mode: 'layers', passage: n, layerA, layerB }` or
`{ mode: 'passages', layer, passageA, passageB }`, where layers are the canonical keys
`latin1541 | newtonLatin | newtonEnglish | modern`. Compare symmetry is implemented by normalizing the two
targets (`{ passage, layer }`) into a canonical order (passage ascending, then canonical layer order)
before storing them, so `compare({layerA:'modern', layerB:'latin1541', ...})` and
`compare({layerA:'latin1541', layerB:'modern', ...})` store the identical `targets` tuple. If fewer than two
distinct targets are resolvable, state is unchanged except `status = 'compare-incomplete'`.

`subscribe(listener)` registers a callback invoked with the new `State` after every action that changes
or attempts to change state (including rejections, so the LUMINA_Extension_Point can react to a rejected
compare or an out-of-range select without this spec defining the message text).

This module imports nothing from the DOM and does not reference `document` or `window`.

### mode-store (`src/projector/mode-store.mjs`)

```js
// createModeStore(storage) -> { getMode(), setMode(mode) }
```

`storage` is injected (a `localStorage`-shaped object in production, a plain in-memory `Map`-backed
fake in tests), so persistence is testable without a browser. Defaults to `'everyday'` when storage has
no stored value. Modes are `'everyday' | 'deep'`; a throwing storage falls back to memory.

### view-models (`src/projector/view-models.mjs`)

Pure functions, each taking `(tabletData, allowList, state, mode)` or a subset, returning plain objects
describing what to render, with no DOM access. Layer labels reuse `LAYER_LABELS` from the
provenance model, so the modern label is always "Modern rendering (original to this project)":

- `scrollViewModel(tabletData, mode)` — 15 passages, each with `latin1541`, `newtonEnglish`, `modern`
  cells aligned by passage number, plus the `newtonLatin` witness in Deep-study mode (Requirement 3.4).
- `hologramViewModel(tabletData, state, mode)` — the revealed passage's three layers and its plain
  sense (Requirement 5.3).
- `examineViewModel(tabletData, allowList, state, mode)` — layers + provenance + labelled
  Documented/Translation notes + the passage's own labelled Interpretation + source region marked
  `approximate: true` + the petreius-1541 image record with credit and rights (Requirement 7). The
  tablet-level Interpretations are added in Deep-study mode. The Examine view also embeds the
  provenance-rights Provenance_Panel (`show(n, { deepStudy })`) in a "Full provenance and rights"
  disclosure, open by default in Deep-study mode.
- `compareViewModel(tabletData, allowList, state)` — the two resolved Compare_Targets with provenance,
  plus the difference notes of the passages involved (Requirement 8.5).
- `modeViewModel(mode)` — which fields to include/exclude for Everyday vs Deep-study
  (Requirement 9.2-9.4).
- `creditsViewModel(tabletData, allowList)` — every Rights_Allowlist_Id actually referenced in
  `tabletData`, with citation and rights status, including khunrath-1609 even though it has no passage
  link, plus every image credit (Requirement 15). Rendered as a "Text and image sources" section inside
  the provenance-rights Credits dialog.
- `statusMessage(state)` — rejected actions map to LUMINA's fixed ghost wording from
  `src/shared/ghost-messages.mjs` (unknown passage, empty compare).

### render (`src/projector/render.mjs`)

The only module allowed to touch `document`/`window`. Builds DOM nodes using `createElement` and
`textContent` (never `innerHTML` with passage-derived strings), sets `aria-label`/`role` attributes from
a small fixed label map, manages `tabindex`/focus-visible styling hooks, and reads
`window.matchMedia('(prefers-reduced-motion: reduce)')` once at startup, passing the boolean result into
the view-model/render calls rather than re-reading it ad hoc (keeps the reduced-motion decision testable
as a pure branch given a boolean).

### LUMINA_Extension_Point (`src/projector/lumina-bridge.mjs`)

`index.html` reserves `<aside id="lumina-mount" aria-label="LUMINA, the library's guide">` inside the
Projector, holding only a placeholder line stating that LUMINA is a mock guide with no network. Once
data has loaded, `main.mjs` resolves `shelfReady` with `{ mount, projector, modeStore, tabletData,
allowList }`, so the `lumina-guide` module can `replaceChildren` the mount and `projector.subscribe`.
The mount element also receives `shelf:state`, `shelf:mode`, `shelf:asset-error` and
`shelf:data-load-error` CustomEvents.

### Rights allow-list boundary

There is no second allow-list. The canonical list is `data/rights-allowlist.json` (mirrored from the
`rights-allowlist` steering document by provenance-rights), checked by `scripts/validate.mjs` and the
`rights-guard` hook. This spec's data-integrity tests read that file.

## Data Models

`data/tablet.json` (canonical shape from provenance-rights; fields added by this spec marked +):

```json
{
  "version": 1,
  "passages": [
    {
      "number": 1,
      "layers": {
        "latin1541":     { "text": "...", "sourceId": "petreius-1541",    "locator": "p. 363" },
        "newtonLatin":   { "text": "...", "sourceId": "newton-keynes-28", "locator": "f. 6r" },
        "newtonEnglish": { "text": "...", "sourceId": "newton-keynes-28", "locator": "f. 2r–v" },
        "modern":        { "text": "...", "sourceId": "original-2026",    "locator": "this project, 2026" }
      },
      "plainSense": { "text": "...", "sourceId": "original-2026", "locator": "this project, 2026" },   (+)
      "notes": [
        { "id": "p1-tn-1", "kind": "Translation note", "text": "...", "sourceIds": ["petreius-1541", "newton-keynes-28"] },
        { "id": "p1-interp-passage", "kind": "Interpretation", "text": "...", "sourceIds": ["original-2026"] },   (+)
        { "id": "p1-interp-alch",  "kind": "Interpretation", "text": "...", "sourceIds": ["original-2026"] },
        { "id": "p1-interp-cosmo", "kind": "Interpretation", "text": "...", "sourceIds": ["original-2026"] },
        { "id": "p1-interp-psych", "kind": "Interpretation", "text": "...", "sourceIds": ["original-2026"], "isModernReading": true }
      ],
      "sourceRegion": { "imageId": "petreius-page-363", "sourceId": "petreius-1541", "approximate": true,
                        "xPct": 29, "yPct": 31, "widthPct": 66, "heightPct": 7 }   (+)
    }
  ],
  "images": [
    { "id": "petreius-page-363", "file": "assets/sources/tabula-smaragdina-petreius-1541.jpg", "title": "...",
      "sourceId": "petreius-1541", "credit": "...", "rightsStatus": "Public domain", "role": "source-page", "extraCaption": "..." },
    { "id": "khunrath-engraving-1609", "file": "assets/sources/khunrath-amphitheatrum-1609.jpg", "title": "...",
      "sourceId": "khunrath-1609", "credit": "...", "rightsStatus": "Public domain", "role": "context", "extraCaption": "..." }
  ]
}
```

Mapping from the requirements' glossary: Latin_Layer = `layers.latin1541`; English_Layer =
`layers.newtonEnglish`; Modern_Layer = `layers.modern` (its display label, "Modern rendering (original to
this project)", is applied by the UI from `LAYER_LABELS`, not stored per passage); Deep_Study_Latin_Witness
= `layers.newtonLatin`; Provenance = `sourceId` + `locator`, resolved against `data/rights-allowlist.json`
for rights and citation; Translation_Note = a note with `kind` "Translation note" (difference 9, "As
above, so below", is `kind` "Documented"); Interpretation = a note with `kind` "Interpretation".

Difference-to-passage mapping (from `research/sources.md`): 1 -> 1; 2 and 3 -> 3; 4 -> 6; 5 -> 7;
6 -> 11; 7 -> 13; 8 -> 15; 9 -> 2. Every passage carries its own Interpretation (from its
`- Interpretation (original-2026):` line) plus the three tablet-level Interpretations.

`Projector_State.State` and `mode-store` shapes are given under **Components and Interfaces** above.

## Error Handling

| Situation | Behavior |
|---|---|
| Data_Builder: a passage is missing a required field in `research/sources.md` | Script exits non-zero with a message naming the passage and field; `data/tablet.json` is not written (no partial file). |
| `select(n)` with `n` outside 1-15 or non-integer | Projector_State unchanged except `status = 'select-rejected'`; event still emitted so a LUMINA panel can react. |
| `reveal()` with no passage selected | Projector_State unchanged except `status = 'reveal-rejected'`. |
| `compare(request)` resolving to fewer than two targets | Projector_State unchanged except `status = 'compare-incomplete'`; the status line shows LUMINA's empty-compare ghost line. |
| `data/tablet.json` or `data/rights-allowlist.json` fails to load at startup | `main.mjs` shows LUMINA's fixed "offline asset" ghost line (from `src/shared/ghost-messages.mjs`) on the Scroll and the stage, and emits `shelf:data-load-error` on `#lumina-mount`. |
| An image fails to load (`<img>` `error` event) | The shared `renderImageFigure` hides the image and shows the offline-asset ghost line while keeping the credit caption; `src/projector/render.mjs`/`main.mjs` emit `shelf:asset-error` with `sourceId` and `imageId`. |
| A source id in `data/tablet.json` is not on the allow-list | `scripts/validate.mjs` (exit 2, ghost error), the `rights-guard` hook, and `test/tablet-data.test.mjs` all reject it. |

## Testing Strategy

All tests run under `node --test` with zero external dependencies, per `tech.md`. DOM-dependent behavior
(animation playback, focus rings, actual rendered contrast, responsive layout at real viewport sizes,
keyboard tab order, and timing-to-interactive) is explicitly out of reach for this suite and is called out
as not mechanically testable here; those are verified by manual/visual QA, not by `test/*.test.mjs`.

### Example-based coverage (fixed inputs, Requirements 1-3, 5, 7-13, 15)

- `tablet-data.test.mjs`: exactly 15 passages; all four text fields non-empty per passage; every
  `Provenance.sourceId` is in the allow-list in `data/rights-allowlist.json`; every Layer/witness text appears verbatim inside
  `research/sources.md` (a semantic substitute for round-trip testing, since this transform has no
  practical inverse — see design note below); all 9 translation notes present and attached to a passage
  number 1-15; every Interpretation note has `kind` `"Interpretation"` and cites only original-2026, with the
  psychological entry flagged `isModernReading: true`; `plainSense` appears verbatim in the sources; the
  UI's Modern layer label equals exactly `"Modern rendering (original to this project)"`.
- `view-models.test.mjs`: `scrollViewModel` returns 3 aligned layers per passage for all 15 passages;
  `hologramViewModel` includes exactly the 3 primary layers; `examineViewModel` includes provenance,
  labelled translation notes, a source region marked `approximate: true`, and an interpretation entry
  only for passages that have one; `modeViewModel` excludes the `newtonLatin` witness in Everyday mode and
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
  entirely); no `src=`/`href=`/`url(` in `index.html`/`styles/library.css` points at an `http(s)://` origin
  other than none (everything is a relative path).
- `build-data-*.test.mjs`: running the Data_Builder against a deliberately truncated copy of
  `research/sources.md` (missing one passage's Modern rendering line) exits non-zero and does not write
  an output file to the test's temp directory.

Randomized correctness properties covering this logic are specified in their own section below
(**Correctness Properties**) and are implemented in `projector-state.test.mjs` and
`build-data-*.test.mjs`.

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
across two distinct random passages), `compare` with targets `(A, B)` records `targets` that deep-equal those recorded for `(B, A)` on two otherwise-identical Projector_State instances.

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
- `:focus-visible` styling is defined once in `styles/library.css` and applied to every interactive element;
  no control removes the outline without replacing it.
- `aria-label` values live in one small map in `src/projector/render.mjs` so they can be grepped and reviewed in one
  place.
- `@media (prefers-reduced-motion: reduce)` disables the unroll animation and any projector-beam motion,
  switching directly to end states.
- A single CSS breakpoint (e.g. `max-width: 720px`) switches the three-column layer grid to a stacked
  single column; touch target sizing uses a shared `--touch-target-min: 44px` custom property applied to
  every button.
- Body text and background colors are defined as CSS custom properties and mirrored into `src/projector/colors.mjs`
  so a contrast-ratio check can run in `node --test`; any future color change must update both and the
  test enforces at least a 4.5:1 ratio for the mirrored pairs.

## Extension Points Summary (for sibling specs)

- **lumina-guide**: `import { shelfReady } from "./projector/lumina-bridge.mjs"`, then render into
  `shelf.mount` (`#lumina-mount`) and `shelf.projector.subscribe(...)`; events fire for every
  select/reveal/enlarge/examine/compare attempt, including rejections. `plainSense` and the
  passage-specific Interpretation note are in the data for LUMINA's explanations.
- **provenance-rights**: already integrated. Its Provenance_Panel is embedded in the Examine view and its
  Credits dialog is opened by the header Credits button, extended with the sources list.
