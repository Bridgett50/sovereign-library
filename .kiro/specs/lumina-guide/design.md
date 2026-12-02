# Design Document

## Overview

LUMINA has two parts:

- **`assets/js/lumina.js`** (the engine) and **`assets/js/lumina-panel.js`** (the panel). See Architecture
  below for the data flow and the reasoning behind splitting them this way.

## Architecture

LUMINA has two parts:

- **`assets/js/lumina.js`** — the engine. A pure ES module with no DOM access, no network access, no
  randomness, and no reliance on wall-clock time. It takes a request (an Action, a Passage_Number or two
  comparison targets, and a Mode) plus the already-loaded Tablet_Data and Rights_Allowlist, and returns a
  plain JavaScript Response object. This is the only module the correctness properties below exercise.
- **`assets/js/lumina-panel.js`** — the panel. It calls the engine, turns a Response into a small plain
  **render model** (an object describing what text, labels, and ARIA attributes should appear — still no
  DOM), and then a thin **mount** function applies that render model to real DOM nodes using `textContent`
  and attribute assignment only. Splitting "decide what to render" from "touch the DOM" keeps the
  decision logic testable under `node --test` with zero dependencies, consistent with `tech.md`; the thin
  DOM-application step is exercised by manual/visual QA (see Testing Strategy) rather than unit tests,
  since this project adds no DOM-simulation dependency.

Both files load `data/tablet.json` and `data/rights-allowlist.json` as already-parsed JS objects — passed
in by the caller (the main page script), not fetched by `lumina.js` itself. This keeps the engine a pure
function of its arguments, per Requirement 1 and Requirement 12.

```
data/tablet.json ─┐
data/rights-allowlist.json ─┤──> lumina.js (pure engine) ──> Response (plain object)
request {action, passage(s), mode} ─┘                              │
                                                                     ▼
                                                        lumina-panel.js: toRenderModel(Response)
                                                                     │  (plain object: text + labels + aria flags)
                                                                     ▼
                                                        lumina-panel.js: mount(root, renderModel)
                                                                     │  (textContent + attributes only)
                                                                     ▼
                                                                  DOM / user
```

## Components and Interfaces

### Tablet_Data shape (assumed; finalized by the data-generation spec)

`data/tablet.json` is an object keyed by passage id. Shape, derived from the facts already recorded in
`research/sources.md`:

```js
{
  "passages": {
    "1": {
      "number": 1,
      "layers": {
        "latinPetreius":  { "text": "Verum sine mendacio...", "provenanceId": "petreius-1541" },
        "latinNewton":    { "text": "Verum est sine mendacio...", "provenanceId": "newton-keynes-28" },
        "englishNewton":  { "text": "Tis true without lying...", "provenanceId": "newton-keynes-28" },
        "modernRendering":{ "text": "It is true, without falsehood...", "provenanceId": "original-2026" }
      },
      "translationNotes": [
        { "text": "1541 reads \"Verum sine mendacio\"; Newton's Latin copy reads \"Verum est sine mendacio\".",
          "provenanceId": "original-2026" }
      ],
      "interpretations": [
        { "text": "Alchemical reading: ...", "provenanceId": "original-2026" }
      ]
    }
  }
}
```

- Every object with a `text` field also carries a `provenanceId` — this is what Requirement 7 checks
  against Rights_Allowlist.
- `translationNotes` and `interpretations` are arrays and may be empty (Requirement 3.2, Requirement 5.2).
- There is no Hortulanus field anywhere in this shape (Requirement 7.7 is satisfied structurally: the
  engine has nothing to read even if it wanted to).
- Passage numbers are the object keys `"1"`..`"15"` as well as the `number` field, so `lumina.js` can
  validate range without a separate lookup table.

### Rights_Allowlist shape (assumed; matches `rights-allowlist.md`)

```js
{
  "allowedProvenanceIds": ["petreius-1541", "newton-keynes-28", "khunrath-1609", "original-2026"]
}
```

### Response / Statement / Label types (JSDoc, no TypeScript build step)

```js
/**
 * @typedef {"Documented"|"Translation_Note"|"Interpretation"} Label
 * @typedef {{ text: string, label: Label, provenanceId: string }} Statement
 * @typedef {{
 *   type: "explain"|"explore"|"compare"|"factVsSpeculation"
 *        |"unknownPassageError"|"blockedSourceError"|"emptyCompareError"|"offlineAssetError",
 *   openingLine?: string,
 *   statements: Statement[],
 *   sections?: { documented: Statement[], translationNote: Statement[], interpretation: Statement[] }
 * }} Response
 */
```

- Content Responses (`explain`, `explore`, `compare`, `factVsSpeculation`) always have `openingLine` set
  and `statements` non-empty (Requirement 9.1); `factVsSpeculation` additionally sets `sections`.
- Ghost_Error Responses never set `openingLine` (Requirement 9.3) and always have exactly one Statement.
- Ghost_Error Statements use `label: "Documented"` is intentionally **not** used — error text is not a
  factual claim about the tablet, so error Statements carry `label: null` and are rendered by the panel
  through a separate error-only path, distinguished purely by `type` (Requirement 8.5). This keeps
  Requirement 6.1 ("every Statement... exactly one Label") scoped to content Statements, matching its
  intent (labelling claims about the tablet, not UI chrome).

### LUMINA_Engine API (`assets/js/lumina.js`)

```js
export function explain(tabletData, allowlist, passageNumber, mode) -> Response
export function explore(tabletData, allowlist, passageNumber, mode) -> Response
export function compareLayers(tabletData, allowlist, passageNumber, layerIdA, layerIdB, mode) -> Response
export function comparePassages(tabletData, allowlist, passageNumberA, passageNumberB, mode) -> Response
export function factVsSpeculation(tabletData, allowlist, passageNumber, mode) -> Response
export function aboutDisclosure() -> { text: string }
export const OPENING_LINES // fixed, exported array for test introspection
export const GHOST_ERRORS  // fixed, exported map of the four exact error strings
```

Every function above is pure: same arguments in, deep-equal Response out (Requirement 1.5), no
`Math.random`, no `Date`, no `fetch`, no `process.env` access (Requirements 1.2–1.4, 12.2). `mode` is
`"everyday"` or `"deepStudy"`; anything else (including `undefined`) is treated as `"everyday"`
(Requirement 10.3).

Internally, each function:
1. Validates the passage number(s)/layer ids. Out-of-range or malformed → `GHOST_ERRORS.unknownPassage`.
2. Resolves provenance ids for the Layers/notes/interpretations it will use. Any id not in
   `allowlist.allowedProvenanceIds` → `GHOST_ERRORS.blockedSource`.
3. Builds Statements only by copying `text`/`provenanceId` pairs already present in `tabletData` (this is
   what makes Requirement 7.1/7.2's grounding property hold — the engine has no code path that
   synthesizes Statement text from anything else).
4. Prepends a deterministically chosen `openingLine` (selected by `(passageNumber + actionIndex) %
   OPENING_LINES.length`, so it is a pure function of the request, per Requirement 9.2).

`compareLayers`/`comparePassages` with a missing second target (`undefined`/`null` passed in) →
`GHOST_ERRORS.emptyCompare` (Requirement 4.3/8.3). An `assetUnavailable` boolean flag, passed in by the
caller when the Projector reports a failed image/asset load, short-circuits any action to
`GHOST_ERRORS.offlineAsset` (Requirement 8.4) — `lumina.js` never checks asset availability itself, since
it performs no I/O.

### LUMINA_Panel (`assets/js/lumina-panel.js`)

```js
export function toRenderModel(response) -> RenderModel   // pure, unit-tested
export function mount(rootElement, renderModel) -> void  // DOM application, not unit-tested
export function aboutPanelRenderModel() -> RenderModel   // pure, unit-tested
```

`RenderModel` is a plain object the panel's DOM layer applies verbatim:

```js
/**
 * @typedef {{
 *   ariaLive: "polite",
 *   openingLine: string|null,
 *   items: { text: string, labelText: string|null }[],   // labelText is visible text, never a colour-only cue
 *   isError: boolean
 * }} RenderModel
 */
```

`mount()` creates/updates DOM nodes with `el.textContent = ...` and `el.setAttribute(...)` only — never
`innerHTML` (Requirement 14.1). The container element carries `aria-live="polite"` and
`aria-atomic="true"` set once at panel init (Requirement 13.1). Reduced motion is handled by a CSS class
toggled from `window.matchMedia('(prefers-reduced-motion: reduce)').matches`, read once at mount time
(Requirement 13.4); `toRenderModel` itself takes an explicit `reducedMotion` boolean rather than reading
`matchMedia`, so the decision ("suppress the entrance animation flag") stays a pure, testable function and
only the one-line `matchMedia` read lives in untested DOM glue.

## Data Models

See "Tablet_Data shape" and "Rights_Allowlist shape" above. `lumina.js` treats both as read-only inputs; it
never mutates or re-serializes them.

## Error Handling

| Condition | Ghost_Error | Exact text |
|---|---|---|
| Passage_Number not an integer 1–15 | `unknownPassageError` | "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15." |
| A required Layer's `provenanceId` not in allow-list | `blockedSourceError` | "I'm a ghost, not a pirate. That source isn't on the allow-list." |
| Compare called with fewer than two targets | `emptyCompareError` | "Comparing a scroll to nothing is very zen, but pick two passages first." |
| Caller reports `assetUnavailable: true` | `offlineAssetError` | "The candle flickered and a page didn't load. Refresh and I'll relight it." |

All four are returned as normal Response values, never thrown exceptions — callers never need a `try/catch`
around the engine (reinforces Requirement 1's "pure function" framing and keeps `lumina-panel.js` simple).

## Correctness Properties

Properties are grouped by the requirement they verify; each is intended as a `node --test` + a small
hand-rolled generator (no PBT library dependency, per `tech.md`'s zero-dependency rule — "100 iterations"
is achieved with a seeded pseudo-random loop using `Math.random`-free, deterministic test-local generators
so the *tests* stay deterministic even though they explore many inputs).

### Property 1: Determinism

**Validates: Requirements 1.4, 1.5, 9.2**

For any valid generated request, calling the matching engine function twice produces deep-equal Response
objects.

### Property 2: Grounding — no invented text

**Validates: Requirements 7.1, 7.2**

For any generated Tablet_Data fixture and any valid request, every emitted Statement's `text` equals some
`text` field reachable in that fixture (layers, translationNotes, or interpretations, matching the
Statement's `label`).

### Property 3: Grounding — allow-list

**Validates: Requirements 7.3, 7.4**

For any generated fixture where some provenance ids are removed from the allow-list, every emitted
Documented Statement's `provenanceId` is in the allow-list, and any request that would need a removed id
instead returns `blockedSourceError`.

### Property 4: Label invariant

**Validates: Requirements 6.1, 6.4**

For any generated request, every Statement in `statements` (content Responses only) has a `label` of
exactly `Documented`, `Translation_Note`, or `Interpretation`; a fixture field with a missing/unrecognized
label never produces a Statement.

### Property 5: Interpretation count

**Validates: Requirements 3.1, 3.2**

For any generated fixture, the number of Interpretation Statements in an `explore` Response equals the
fixture's interpretations array length (0 → one "none recorded" Documented Statement instead).

### Property 6: Compare symmetry and completeness

**Validates: Requirements 4.1, 4.2**

For any two valid Layer ids of one passage, `compareLayers` includes both Layers' text and every recorded
translationNote; for any two valid Passage_Numbers, `comparePassages` includes exactly one
Modern_Rendering Statement per passage.

### Property 7: Fact-vs-speculation partition

**Validates: Requirements 5.1, 5.2**

For any generated fixture, every content Statement the engine would produce for that passage appears in
exactly one of the three `sections`, and an empty section is represented, never omitted.

### Property 8: Unknown passage domain

**Validates: Requirements 8.1**

For any generated non-1–15 integer, non-integer, or out-of-type value used as a Passage_Number, every
Action returns `unknownPassageError` with the exact fixed text.

### Property 9: Opening line presence/absence invariant

**Validates: Requirements 9.1, 9.3**

For any valid content request, the Response has exactly one `openingLine`, drawn from `OPENING_LINES`;
for any of the four error conditions, the Response has no `openingLine`.

### Property 10: Mode behavior

**Validates: Requirements 10.1, 10.2, 10.3**

For any generated request and any Mode value (including unrecognized garbage), `mode !== "deepStudy"`
behaves identically to `mode === "everyday"` (no Latin Statements, no citations); `mode === "deepStudy"`
always includes both Latin Statements, every translationNote, and a provenance citation per Statement.

### Property 11: Response shape invariant

**Validates: Requirements 15.3**

For any request (valid or invalid), the return value is a plain object (`typeof response === "object"`,
not `null`, no DOM reference reachable from it).

### Property 12: Render model structural check

**Validates: Requirements 6.2, 6.3, 13.1**

Example-based, not generated: for one representative Response of each `type`, `toRenderModel` produces an
`items` array where every entry has a non-null `labelText` string (for content types) and the top-level
`ariaLive` field is always `"polite"`.

Properties 1–11 are pure-data generators (integers, strings, small arrays) — cheap, in-memory, and
appropriate for property-based testing per the project's own PBT guidance. Property 12 and the exact-text
Ghost_Error checks (Requirement 8.1–8.4 fixed strings, Requirement 7.5 fixed disclosure string, Requirement
11.1 fixed About text) are better suited to example-based tests, matching the prework analysis above.

## Testing Strategy

All under `node --test`, zero dependencies, consistent with `tech.md`:

- `test/lumina.engine.test.mjs` — Correctness Properties 1–11 above, plus one example test per Ghost_Error
  exact string and one for the Modern_Rendering disclosure label text (Req 7.5).
- `test/lumina.panel-model.test.mjs` — Correctness Property 12, plus static source-text checks: read
  `assets/js/lumina.js` and `assets/js/lumina-panel.js` as text and assert the absence of `"innerHTML"`,
  `"fetch("`, `"XMLHttpRequest"`, `"process.env"`, `"document."` (in `lumina.js` only), and any `import`
  of a package name (vs. a relative path) — covering Requirements 1.2, 1.3, 12.1, 12.2, 14.1, 14.2.
- `test/lumina.about.test.mjs` — Requirement 11.1/11.2: `aboutDisclosure()`/`aboutPanelRenderModel()`
  return the mock-guide disclosure text and need no passage argument.
- Requirements 13.2, 13.3, 13.5, 14.3 (true keyboard operability, focus-ring visibility, computed contrast
  ratio, and CSP enforcement) need a real browser and are **not** covered by `node --test`; they are
  verified by manual/visual QA when the panel is wired into `index.html`, and are called out as a
  follow-up manual check in `tasks.md` rather than an automated task.

## Accessibility & Security Notes

- Labels are always rendered as text (`labelText`), never conveyed by colour alone (Requirement 6.3); a
  CSS colour may be layered on top for sighted users but is not load-bearing for comprehension.
- `mount()` only ever sets `textContent`/attributes, so there is no innerHTML sink for untrusted strings
  (Requirement 14.1) — moot in practice since all text originates from the trusted, escaped-at-rest
  `data/tablet.json`, but the code path stays safe even if that assumption is ever violated.
- No part of LUMINA issues or depends on a third-party network request (Requirements 1.2, 14.2); the
  strict CSP meta tag (defined by the overall page, outside this spec's scope) needs no relaxed directive
  for LUMINA to function (Requirement 14.3).

## Out of Scope

- The Projector's own selection/reveal/enlarge/layout behavior and the `data/tablet.json` generation
  pipeline are specified elsewhere; this design only fixes the shape LUMINA assumes for its two data
  inputs.
- A real language model integration is explicitly out of scope for this build (per `lumina-voice.md`).
