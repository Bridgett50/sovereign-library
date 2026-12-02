# Implementation Plan

## Overview

Adds deep links (`#passage-N`, Copy link) and per-layer Chicago/MLA citations to the existing projector and
provenance panel, in TDD order: two failing test tasks first, then the pure modules that turn them green, then the
citation block UI, then the page wiring, then final verification. Vanilla ES modules, `node --test`, zero dependencies
(`tech.md`). Layout, selection and reveal behavior belong to the scroll-projector spec and are not changed.

**Conventions for every task.**

- Names are exactly those in design.md: `parsePassageHash` (no alias), `formatPassageHash`, `formatDeepLink`,
  `createHashController({ win, projector, onInvalid })` in `src/projector/hash-controller.mjs`,
  `copyText(win, text)` in `src/shared/clipboard.mjs`, `buildCitation`, `CITATION_STYLES`, `TEMPLATE_TOKENS`,
  `SOURCE_CONSTANTS`, `createCitationBlock` in `src/provenance/citation-block.mjs`.
- `citation-model.mjs` and `deep-link.mjs` are pure: no DOM, network, `Date`, `Math.random` or argument mutation
  (Req 7.1). All DOM uses `el()` from `src/shared/dom.mjs`, never `innerHTML` (Req 7.2). The Ghost_Message is
  `UNKNOWN_PASSAGE` from `src/shared/ghost-messages.mjs`, imported and never retyped.
- `createProvenancePanel(container, data, { citationBlock } = {})` takes the block as an optional third argument, so
  every existing call (`src/main.mjs`, `src/provenance/mount.mjs`) and existing test passes before and after wiring.
- Tests use plain `for` loops over all 15 passages and both styles on the real `data/tablet.json` and
  `data/rights-allowlist.json`. No PBT library exists in this repo. Fakes are injected; no browser or jsdom.
- App entry is `src/main.mjs`; the stylesheet is `styles/library.css` (not `provenance.css`). No two tasks in one wave
  write the same file.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2"] },
    { "id": 1, "tasks": ["3", "4"] },
    { "id": 2, "tasks": ["5"] },
    { "id": 3, "tasks": ["6"] },
    { "id": 4, "tasks": ["7"] }
  ]
}
```

## Tasks

- [ ] 1. Record the baseline and write the failing `test/citation-model.test.mjs`
  - Run `node --test` first and note the pass count in the task result (Req 7.5).
  - Structure and locators: for passages 1 to 15 x `chicago`, `mla`, four entries in the order `latin1541`,
    `newtonEnglish`, `newtonLatin`, `modern`; locators p. 363, f. 2r–v, f. 6r read from each passage's own
    `layers.<key>.locator`; the 1541 entry names *De Alchemia* (Nuremberg: Johannes Petreius, 1541) and has no URL; the
    Newton entries name Keynes MS 28, King's College Library, Cambridge, "English translation" / "Latin copy", the
    Chymistry / William R. Newman / Indiana University / 2010 / normalized text credit, and the `newton-keynes-28`
    `whereVerified` URL; the modern entry reads "Modern rendering (original to this project)", names the project title,
    Loving Grace Technologies and 2026, and ends with the passage deep link (Req 4.1 to 4.5).
  - Placeholder and forbidden words: every non-modern entry ends with the lowercase literal `accessed [date]` in both
    styles; the source has no `Date`; no entry contains an actual date or a year other than 1541, 2010, 2026; no entry
    contains "trans.", "translator" or "edited by"; no entry contains `Khunrath`, `khunrath-1609` or `Hortulanus`
    (Req 4.6, 4.9, 5.3).
  - Provenance check (Req 5.3, 5.4). Compute the expected locators, the `newton-keynes-28` URL and the deep link from
    the data, replace each in the entry with a placeholder (longest first), split the rest on the `TEMPLATE_TOKENS`
    punctuation tokens, and require every non-empty fragment to be exactly one of: a placeholder, a `TEMPLATE_TOKENS`
    entry, a `SOURCE_CONSTANTS` entry, a Project_Field (title, "Loving Grace Technologies", "2026"), or "Isaac Newton"
    checked as a substring of the `newton-keynes-28` `what` field. The failure message names the fragment, passage and
    style. Separate tests: every `SOURCE_CONSTANTS` entry occurs verbatim in `research/sources.md`; a negative test
    feeds the checker an entry with an injected phrase that occurs in `research/sources.md` but is in none of the
    closed lists and asserts the checker rejects it (a second one with an invented phrase such as "Steele and Singer
    1928").
  - Mode independence and purity: the same text for the same passage, style and base URL when `modeStore` is
    `everyday` or `deep`, and `buildCitation` takes no mode argument (Req 4.7). Out-of-range and non-integer inputs
    (0, 16, 1.5, "3", null) give `lines: []` and `UNKNOWN_PASSAGE` for both styles (Req 4.8). Frozen inputs are not
    mutated and a second call returns identical output (Req 7.1).
  - Confirm the file fails now because `src/provenance/citation-model.mjs` does not exist.
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.3, 5.4, 7.1, 7.4, 7.5_

- [ ] 2. Write the failing `test/deep-link.test.mjs` and `test/clipboard.test.mjs`
  - `deep-link.test.mjs`, parsing: round trip `parsePassageHash(formatPassageHash(n))` for 1 to 15 against the real
    passage numbers. `{kind:'invalid'}` for `#passage-99`, `#passage-0`, `#passage-16`, `#passage-01`, `#passage-07`,
    `#passage-+3`, `#passage--3`, `#passage-3x`, `#passage-abc`, `#passage- 3`, `#foo`, `passage-3`, and non-string
    input (42, `{}`, `[]`). `{kind:'none'}` for `""`, `"#"`, `null`, `undefined`. `formatDeepLink(baseUrl, n)` builds
    an absolute URL from arguments, and the module source has no `window`, `location` or `document` (Req 1.3 to 1.5,
    3.1).
  - `deep-link.test.mjs`, controller, with a fake `win` (`location.hash`, `history.pushState`, `scrollTo`, `focus`,
    `addEventListener`, `removeEventListener`; every call recorded) and a fake `projector` (`select`, `reveal`,
    `subscribe`, `getState().selectedPassage` settable) plus an `onInvalid` spy:
    - load with `#passage-7`: `select(7)` then `reveal()`, no `pushState` (Req 1.1).
    - Back scenario: load `#passage-3`; the reader selects 5 (one `pushState('#passage-5')`); Back sets the hash to
      `#passage-3` and fires the event: `select(3)` then `reveal()` are called and no history entry is written
      (Req 2.4, 2.6).
    - a `hashchange` and a `popstate` for the same hash back to back: one selection, because the second sees the
      current selection already equal (Req 2.6).
    - Back to an empty hash: no projector call, no `onInvalid`, selection unchanged (Req 2.5, 1.3).
    - `#passage-99` or `#passage-07`: no projector call, no write, `onInvalid` called once (Req 1.4).
    - reader selects N when the hash already equals `#passage-N`: no `pushState` (Req 2.2); reader selects a different
      N: exactly one `pushState(null, '', '#passage-N')` (Req 2.1); a hash-driven select never writes back (Req 2.6);
      a rejected or `null` selection writes nothing.
    - across all the cases above: `scrollTo` and `focus` on the fake `win` are never called by the controller, and
      `location.hash` is never assigned (Req 2.3).
  - `clipboard.test.mjs` with a fake `navigator`: `copyText(win, text)` resolves `{ok:true}` and passes the exact text
    when `writeText` resolves; `{ok:false}` when `win.navigator` or `clipboard` is missing; `{ok:false}` and no throw
    when `writeText` rejects.
  - Confirm both files fail now because `src/projector/deep-link.mjs`, `src/projector/hash-controller.mjs` and
    `src/shared/clipboard.mjs` do not exist.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 6.3, 6.4, 7.1, 7.4_

- [ ] 3. Implement `src/provenance/citation-model.mjs`
  - Export frozen `CITATION_STYLES`, `TEMPLATE_TOKENS`, `SOURCE_CONSTANTS` (the eleven glossary strings, no more) and
    `buildCitation(passageNumber, style, ctx)` with `ctx = { tabletData, allowList, deepLink }`. Read layers through the
    existing `getProvenance` in the order `latin1541`, `newtonEnglish`, `newtonLatin`, `modern`.
  - Build Chicago and MLA text only from template tokens, source constants, `getProvenance` / allow-list fields, the
    project fields and `ctx.deepLink`. "Isaac Newton" is taken from the `newton-keynes-28` `what` field. End each
    non-modern entry with `accessed [date]`. No entry for `khunrath-1609`. Use no "trans.", "translator" or "edited by".
    Where `research/sources.md` or the allow-list lacks a fact the design example shows, use only wording present there.
  - Return `{ style, lines: [], message: UNKNOWN_PASSAGE }` for anything but an integer 1 to 15 or an unknown style;
    `text` joins the four entries with blank lines.
  - Turns `test/citation-model.test.mjs` green; run it, then the full suite.
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.3, 5.4, 7.1_

- [ ] 4. Implement `deep-link.mjs`, `hash-controller.mjs` and `clipboard.mjs`
  - `src/projector/deep-link.mjs` (pure): `parsePassageHash` with `/^#passage-([1-9][0-9]?)$/` plus a 1 to 15 range
    check, `formatPassageHash`, `formatDeepLink(baseUrl, n)`. Import `PASSAGE_COUNT` from `projector-state.mjs`.
  - `src/projector/hash-controller.mjs`: `createHashController({ win, projector, onInvalid })` returning
    `{ attach, handle }`. `handle` ignores `none`, calls `onInvalid()` for `invalid`, returns when the parsed number
    equals `projector.getState().selectedPassage` (the duplicate-event rule; no remembered last hash), otherwise sets a
    `fromHash` guard and calls `select(n)` then `reveal()`. A projector subscriber writes `win.history.pushState(null,
    '', hash)` only for a successful reader `select` whose hash differs and only when the guard is off. `attach`
    listens to `hashchange` and `popstate`, subscribes, runs `handle()` once and returns an unsubscribe function. No
    `location.hash =`, no `scrollTo`, no `focus`.
  - `src/shared/clipboard.mjs`: `copyText(win, text)` tries `win.navigator?.clipboard?.writeText(text)` and always
    resolves `{ ok: boolean }`, never rejects.
  - Turns `test/deep-link.test.mjs` and `test/clipboard.test.mjs` green; run them, then the full suite.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 7.1_

- [ ] 5. Build the citation block, mount it in the provenance panel, and style it
  - `src/provenance/citation-block.mjs`: `createCitationBlock({ tabletData, allowList, baseUrl, announce, win })`
    returns `{ element, show(passageNumber) }`, built with `el()` only. It has a labelled Chicago / MLA radio group
    that starts on Chicago on every load and is never written to `localStorage`, `sessionStorage`, cookies or the URL,
    the four entries from `buildCitation`, and a Copy citation button. A style change re-renders from `buildCitation`
    only and keeps the passage. It calls `copyText(win, text)`: on `ok` it announces "Citation copied"; otherwise it
    shows a labelled read-only `textarea` with the text selected and focused and announces "Copy the citation from the
    box".
  - `src/provenance/provenance-panel.mjs`: change the signature to `createProvenancePanel(container, data = null,
    { citationBlock } = {})`. When a block is given, `show()` includes `citationBlock.element` after the layer list and
    calls `citationBlock.show(passageNumber)` in both everyday and deep-study mode, with identical content and no use
    of `modeStore`; without a block the output is unchanged.
  - `styles/library.css`: citation block rules next to the existing `.citation-list` rules: native focus rings kept,
    44 px minimum targets, one column with no horizontal overflow at 375 px, no transition under
    `prefers-reduced-motion`, colors only from `src/projector/colors.mjs` (body text at least 4.5:1).
  - Add `test/citation-block.test.mjs` using the fake DOM of `test/panel-labels.test.mjs` and
    `test/panel-no-markup.test.mjs`: Chicago is the default; MLA changes all four entries and keeps the passage; both
    modes render the same block; every control has a visible label and accessible name; success announces "Citation
    copied"; a rejecting and a missing clipboard show the labelled textarea with the exact text and announce "Copy the
    citation from the box"; no storage writes; no `innerHTML`; the panel without a block renders exactly as before.
    `security-scan.test.mjs` and the existing panel tests must still pass.
  - _Requirements: 5.1, 5.2, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 7.2, 7.3, 7.4, 7.5_

- [ ] 6. Wire hash sync, the citation block and Copy link into `src/main.mjs` and `src/projector/render.mjs`
  - `src/main.mjs`: read `baseUrl = location.origin + location.pathname + location.search` once; create the citation
    block and pass it as `createProvenancePanel(null, { tabletData, allowList }, { citationBlock })`; after the shelf
    is ready call `createHashController({ win: window, projector, onInvalid }).attach()`, where `onInvalid` writes
    `UNKNOWN_PASSAGE` to the existing `#projector-status` line with the `is-ghost` class used for `select-rejected`.
    `#passage-7` on load then opens passage 7 revealed. `src/provenance/mount.mjs` is left unchanged.
  - `src/projector/render.mjs`: add a Copy link button, a visually hidden reason element and a hidden labelled
    read-only fallback input to the `.toolbar` group, built with `el()`. The button is disabled with
    `aria-describedby` pointing at the reason while nothing is selected (Req 3.4). On activation it calls
    `copyText(win, formatDeepLink(baseUrl, n))`: on `ok` the status line says "Link copied"; otherwise the input shows
    the link, is selected and focused, and the status line says "Copy the link from the box". Reuse the existing polite
    status line; add no live region and no network request. The CSP meta tag in `index.html` stays byte-identical.
  - `styles/library.css`: this task includes the CSS for the Copy link button and the fallback input: visible focus
    ring, 44 px target, no horizontal overflow at 375 px, no transition under `prefers-reduced-motion`.
  - Add `test/copy-link.test.mjs` with the fake `navigator` and the fake DOM harness: the button is disabled and has
    its `aria-describedby` reason when nothing is selected; with passage N selected a successful write passes exactly
    `formatDeepLink(baseUrl, N)` and the polite status line reads "Link copied"; a missing API and a rejection show
    the read-only, labelled input holding the link, selected and focused, with the status "Copy the link from the box".
    Extend `test/projector-page.test.mjs` with page-level checks: the toolbar has a labelled Copy link control,
    `src/main.mjs` imports the controller and the citation block, no `innerHTML`, no new inline script, CSP unchanged.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.4, 3.1, 3.2, 3.3, 3.4, 6.1, 6.5, 6.6, 7.2, 7.3, 7.5_

- [ ] 7. Final verification and README note
  - Run the full `node --test` and `node scripts/validate.mjs`; both must pass, with the task 1 baseline count plus the
    new tests (Req 7.5). Run `git status` to confirm only the files named in tasks 1 to 6, `README.md` and this spec
    changed.
  - Manual check against `python3 -m http.server` in headless Chrome: `/#passage-7` opens passage 7 revealed;
    `/#passage-99` shows the Ghost_Message and keeps the selection; selecting another passage updates the address,
    adds one history entry and leaves scroll position and keyboard focus where they were; Back returns to the previous
    passage only when the previous history entry had a valid hash (from a bare `/` entry it leaves the selection, as
    Req 2.5 documents) and adds no entry; Copy link and Copy citation work, including the fallback box with the
    clipboard blocked; Chicago / MLA works in everyday and deep-study mode; no horizontal scroll at 375 px; no
    transition under reduced motion; no console errors. Record the results, and anything not checked (a real
    screen-reader pass, a keyboard-only walkthrough), in the task result.
  - Add a short "Share and cite" section to `README.md`: the `#passage-N` format, Copy link, the Chicago / MLA
    citations of the four layers, and the literal `accessed [date]` placeholder the reader fills in.
  - _Requirements: 1.1, 1.4, 2.3, 2.4, 2.5, 3.2, 4.6, 5.2, 6.5, 6.6, 7.3, 7.5_

## Notes

- No task is optional. Tests are written before the code that satisfies them (tasks 1 and 2 before 3 and 4) and live
  inside the task they cover.
- Tasks 1 and 2 are expected to fail when run alone. Do not weaken a test to get green.
- `node --test` does not cover real browser history behavior, the clipboard in a secure context, or the 375 px layout.
  Task 7 covers them manually.
