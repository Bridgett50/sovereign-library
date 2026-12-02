# Design Document

## Overview

LUMINA is a deterministic, offline guide that lives in the projector. Three modules under `src/lumina/`:

| File | Role |
|---|---|
| `lumina.mjs` | Engine. Pure: no DOM, network, clock, randomness or environment. Composes Responses from the loaded data. |
| `lumina-panel.mjs` | Panel. Pure `toRenderModel` / `composeResponse`, plus a DOM layer built only with `el()` (`createElement` + `textContent`). |
| `boot.mjs` | Page glue. Waits for `shelfReady`, mounts the panel into `#lumina-mount`, relays mode and asset-error events. |

**Reconciliation.** The provenance-rights code (`data/tablet.json`, `data/rights-allowlist.json`,
`scripts/build-data.mjs`) and the scroll-projector UI (`src/main.mjs`, `src/projector/*`,
`src/projector/lumina-bridge.mjs`) are canonical. Earlier drafts of this design assumed
`assets/js/lumina*.js` and a hand-invented Tablet_Data shape; both are replaced by the real ones below.

## Architecture

```
data/tablet.json ─┐
data/rights-allowlist.json ─┤─> lumina.mjs (pure) ──> Response (plain object)
{ mode, assetUnavailable } ─┘                              │
                                                           ▼
projector state ─> composeResponse ─> toRenderModel(Response) ─> renderModelNode ─> #lumina-mount
 (src/projector)      (panel, pure)        (pure)                  (el(), text only)
```

`src/main.mjs` imports `./lumina/boot.mjs`. `boot.mjs` awaits `shelfReady` from the bridge, builds the panel with
`{ projector, modeStore, tabletData, allowList }`, and `replaceChildren`s the mount. The mount's `shelf:mode`,
`shelf:asset-error` and `shelf:data-load-error` events drive `panel.refresh()`, `panel.setAssetUnavailable()` and
the offline ghost line. The panel subscribes to `projector.subscribe`, which fires for every action, including
rejections.

## Data shapes (real, from `scripts/build-data.mjs`)

```js
tablet.passages[]: {
  number,                                     // 1..15
  layers: { latin1541, newtonLatin, newtonEnglish, modern }  // each { text, sourceId, locator }
  plainSense: { text, sourceId, locator },    // original-2026
  notes: [{ id, kind, text, sourceIds, isModernReading? }],  // kind: "Documented" | "Translation note" | "Interpretation"
}
allowList.sources[]: { id, what, rights, whereVerified }
```

Passage-specific interpretation: note id `p<N>-interp-passage` (sorted first). The three tablet-level
interpretations repeat on every passage; the psychological one has `isModernReading: true`.

### Response / Statement

```js
Statement = { text, label: "Documented"|"Translation note"|"Interpretation", sourceIds: string[],
              origin, locator, layerKey?, passage?, noteId?, modernReading?, own?, placeholder?,
              citations?: [{ sourceId, what, rights, locator }],        // deep mode only
              truth?, headline?, detail?, evidence?, alsoKind? }         // Truth_Note only
Response  = { type: "explain"|"explore"|"compare"|"factVsSpeculation", passage, mode, openingLine, intro,
              statements: Statement[], sections?: { documented, translationNote, interpretation }, heading? }
GhostError = { type: "unknownPassageError"|"blockedSourceError"|"emptyCompareError"|"offlineAssetError",
               statements: [{ text, label: null, ghost: true }] }     // no openingLine
```

`buildStatement` is the only place a Statement is made. It returns `null` for an unrecognized label, empty text or
missing source ids, so a malformed field can never reach a Response. Error text is not a claim about the tablet,
so ghost Statements carry `label: null` and the panel renders them through a separate path.

## Engine API (`src/lumina/lumina.mjs`)

```js
explain(tabletData, allowList, passageNumber, options)
explore(tabletData, allowList, passageNumber, options)
factVsSpeculation(tabletData, allowList, passageNumber, options)
compareLayers(tabletData, allowList, passageNumber, layerA, layerB, options)
comparePassages(tabletData, allowList, passageA, passageB, layerKey = "modern", options)
truthNotePassages(tabletData, allowList) -> [{ number, short }]
aboutDisclosure() -> { text }
// options = { mode: "deep" | anything else (= everyday), assetUnavailable?: boolean }
```

Check order: `assetUnavailable` → offline ghost; missing/repeated/unknown compare target → empty-compare ghost; bad
passage number or passage absent from the data → unknown-passage ghost; any Statement source id not in the
allow-list → blocked-source ghost. Opening line: `OPENING_LINES[(passage + actionIndex) % length]`.

| Action | Everyday | Deep study |
|---|---|---|
| Explain | modern rendering (Documented, origin "Modern rendering (original to this project)"), plain sense (Interpretation), Truth_Note | adds `latin1541`, `newtonLatin`, `newtonEnglish` Documented, and citations |
| Explore | every recorded Interpretation, passage's own first; none recorded → one Documented line | same, with citations |
| Fact vs speculation | three sections: Documented (Truth_Note first, modern rendering, Newton's English), Translation note, Interpretation (plain sense + interpretations); an empty section gets a "none recorded" Statement | adds Latin layers and citations |
| Compare layers | both layers (Documented), Documented and Translation-note notes of the passage | same, with citations |
| Compare passages | one chosen layer per passage, plus both passages' notes | same, with citations |

### Truth notes

`TRUTH_NOTES` is a frozen table keyed by passage number: `{ noteId, headline, detail, short, evidence[], alsoKind }`.
A Truth_Note is built only when that note id exists in the data. Evidence quotes must be exact substrings of
the layer text or they are dropped (so nothing outlives the data). Wording is taken from `research/sources.md`
"Verified differences between witnesses" items 2 and 9.

- Passage 3 (`p3-tn-2`): both Latin witnesses read "meditatione", Newton's English says "by the mediation of
  one", Newton's Latin adds "et consilio", and whether Newton read "mediatione" is not documented. Data kind is
  `Translation note`, shown as the extra tag "Also a translation note". The label is Documented.
- Passage 2 (`p2-doc-9`): "As above, so below" is in neither witness; the text says what is below is like what is
  above.
- Latin evidence lines (1541 p. 363, Newton's Latin f. 6r) show in Deep study only; Newton's English line always
  shows (everyday text contains no Latin layer text; the single word "meditatione" in the headline is the point
  of the note).

## Panel (`src/lumina/lumina-panel.mjs`)

- `toRenderModel(response, { reducedMotion })` → `{ ariaLive: "polite", type, isError, animate, openingLine, intro,
  heading, passage, items, sections }`. Every content item has a string `labelText`; ghosts have `null`.
  "Passage N:" prefixes appear only when a response covers more than one passage.
- `composeResponse({ tabletData, allowList, state, action, mode, assetUnavailable })` maps projector state to an
  engine call (compare reads `state.compare`).
- `createLuminaPanel(...)` builds the DOM: header (orb, name, "mock guide" note, About button), About disclosure,
  context line, `aria-live="polite" aria-atomic="true"` body, and an action row (Explain, Explore meanings, Fact vs
  speculation, Compare; `aria-pressed` marks the current one; each `aria-label` starts with the visible text).
- Repaints only when passage, compare targets, action, mode or notice change, so zooming or revealing does not
  re-announce the answer.

### One path

Select passage → LUMINA explains at once (action resets to Explain on a new passage) → optional Explore / Fact vs
speculation / Compare. Compare with nothing chosen shows the empty-compare ghost line and opens the projector's
compare form (`#ctl-compare`, only when closed). A finished projector comparison switches the guide to Compare.
Deep study stays the projector's single toggle. With nothing selected LUMINA shows two buttons, one per passage with
a Truth_Note, that select and reveal it. Each selected scroll row has an "Ask LUMINA" button
(`src/projector/render.mjs`) that scrolls the guide into view and focuses `#lumina-title`.

Projector rejections are answered in LUMINA's voice (`select-rejected` → unknown passage, `compare-incomplete` →
empty compare) until the next accepted action. A `shelf:asset-error` event shows the offline ghost line.

## Error handling

| Condition | Ghost | Text (from `src/shared/ghost-messages.mjs`, quoted in `lumina-voice.md`) |
|---|---|---|
| Passage not an integer 1–15, or absent from the data | `unknownPassageError` | "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15." |
| A Statement's source id not on the allow-list | `blockedSourceError` | "I'm a ghost, not a pirate. That source isn't on the allow-list." |
| Compare target missing, repeated or unknown | `emptyCompareError` | "Comparing a scroll to nothing is very zen, but pick two passages first." |
| `assetUnavailable` / `shelf:asset-error` / data load error | `offlineAssetError` | "The candle flickered and a page didn't load. Refresh and I'll relight it." |

None is thrown; callers never need `try/catch`.

## Correctness properties (seeded generators from `test/fixtures/repeat.mjs`, no PBT dependency)

1. Determinism, plain-object shape. 2. Grounding: every text is a data field or a fixed none-recorded line.
3. Allow-list: a removed id blocks every Statement that needs it. 4. Label invariant; malformed fields never
appear. 5. Explore count. 6. Compare completeness. 7. Fact-vs-speculation partition. 8. Unknown-passage domain.
9. Opening line present for content, absent for ghosts. 10. Mode default and deep additions. 11. Render-model
structure (example-based). Plus real-data tests for all 15 passages and the two truth notes.

## Testing

`test/lumina-engine.test.mjs` (properties 1–10, ghost text vs `lumina-voice.md`, About, static purity),
`test/lumina-real-data.test.mjs` (real data, truth notes against `research/sources.md`),
`test/lumina-panel.test.mjs` (render model, panel under the fake DOM, wiring, CSS). Real keyboard behaviour,
focus-ring visibility, computed contrast and CSP enforcement need a browser; see tasks.md task 15.

## Accessibility and security

- Labels are text chips ("Documented", "Translation note", "Interpretation"), never colour alone. Interpretation
  items also use a dashed rail.
- Colours reuse the contrast-tested pairs in `src/projector/colors.mjs` (hologram text on hologram background,
  gold headings, hologram labels). The global `:focus-visible` ring applies to every control.
- Reduced motion: `animate: false` drops the entrance class; CSS switches off the truth-note glow and entrance
  under `prefers-reduced-motion` and the `.reduced-motion` class.
- Text-only DOM (`el()`), no `innerHTML`, no `fetch` in LUMINA code, no third-party requests; the strict CSP in
  `index.html` is unchanged.

## Out of scope

A real language model (see `lumina-voice.md`), and the projector's own selection/reveal/enlarge/layout behaviour.
