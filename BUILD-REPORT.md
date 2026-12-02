# Build report: who wrote what

All times Dec 2, 2026, America/Chicago (CT). Kiro CLI 3.8.1, V3 engine, headless (`--no-interactive`).
Raw transcripts of every Kiro session are in `kiro-logs/*.jsonl`. Credits come from each session's final `session_usage` event.

## Kiro sessions
| # | Session (log) | Surface | Model | Credits | Result |
|---|---|---|---|---|---|
| 1 | spec-scroll-projector | spec mode | claude-sonnet-5.5 | 18.86 | requirements/design/tasks |
| 2 | spec-lumina-guide | spec mode | claude-sonnet-5.5 | 13.72 | requirements/design/tasks |
| 3 | spec-provenance-rights | spec mode | claude-sonnet-5.5 | 20.09 | requirements/design/tasks |
| 4 | impl-1-provenance-rights | default mode, tasks | claude-sonnet-5.5 | 31.46 | allow-list, data builder, validator, hooks, panels, 123 tests |
| 5 | impl-2-scroll-projector | default mode | claude-opus-5.5 | 7.52 | aborted: CLI session logged out (AccessDeniedError); no files changed |
| 6 | impl-2b-scroll-projector | default mode, tasks | claude-opus-5.5 | 59.11 | scroll, projector, styles, view models, tests (170 total) |
| 7 | agent-source-verifier-attempt1 | custom agent + fetch MCP | claude-sonnet-5.5 | 1.26 | failed honestly: sandbox DNS (198.18.x) blocked by fetch server |
| 8 | agent-source-verifier | custom agent + fetch MCP | claude-sonnet-5.5 | 2.35 | research/verification-log.md: Newton Latin 15/15 MATCH, English 11 MATCH + 4 MINOR punctuation |
| 9 | impl-3-lumina-guide | default mode, tasks | claude-sonnet-5.5 | 37.62 | LUMINA engine + panel, featured truth notes (211 tests) |
| 10 | hook-demo-0-steering-refusal | default mode | claude-haiku-5.5 | 0.02 | Kiro refused to add a copyrighted source, citing the steering allow-list |
| 11 | impl-4-guard-gap-and-hook-demo | default mode | claude-sonnet-5.5 | 6.70 | tests-first fix for unknown layer keys; one sanctioned write was **denied by the rights-guard hook** (quoted in log) |
| 12 | qc-judge-1 | custom agent judge-qc | gpt-5.6-luna | 3.05 | independent mock judging, pass 1: 8.0/10 (docs/qc-report-pass1.md) |
| 13 | impl-5-qc1-fixes | default mode | claude-sonnet-5.5 | 17.11 | one clear first-run path, focus + short status, 375 px layout, Khunrath rights wording |
| 14 | agent-source-verifier-pass2 | custom agent | claude-sonnet-5.5 | 4.59 | read the 1541 page image: 11 MATCH + 4 punctuation-only; confirmed *meditatione* and the absence of "as above, so below" |
| 15 | qc-judge-2 | custom agent judge-qc | gpt-5.6-luna | 2.87 | independent mock judging, pass 2: 8.8/10 (docs/qc-report-pass2.md) |
| 16 | spec-cite-and-link | spec mode | claude-sonnet-5.5 | 29.40 | requirements/design/tasks for deep links + citations |
| 17 | impl-6-cite-and-link | default mode, tasks (tests first) | claude-sonnet-5.5 | 22.80 | `#passage-N` deep links, Copy link, Chicago/MLA citation blocks, README learners section (306 tests) |
| 18 | impl-7-qc2-fixes | default mode | claude-sonnet-5.5 | 5.09 | QC pass 2 source-wording fixes: Hortula caption, e-rara credit, unverified details labelled, agent config, live region, log appendix (318 tests) |
| 19 | qc-judge-3 | custom agent judge-qc | gpt-5.6-luna | 2.84 | independent mock judging, pass 3: 8.8/10, Presentation 8 (docs/qc-report-pass3.md) |
| 20 | qc-judge-4 | custom agent judge-qc | gpt-5.6-luna | 2.57 | confirmation pass: 8.8/10 (Presentation 9 now; Technological 8 only because the Kiro CLI re-dirtied `source-verifier.json` at agent startup; fixed afterwards, see below) |

| 21 | spec-papyrus-room-restyle | spec mode | claude-sonnet-5.5 | 52.87 | requirements/design/tasks for the papyrus-room restyle |
| 22 | impl-8-papyrus-room-restyle | default mode, tasks | claude-sonnet-5.5 | 38.13 | restyle: limestone-room background, brass projector sprite, papyrus grain, concept-art credits, 373 tests |

Total, sessions 1–22: **≈380.0 credits**, plus 0.29 credits for an earlier scratch test outside this repo, plus 0.44 credits for a separate design-review run (gpt-5.6-luna) outside this repo.

## Written by a human (or the research assistant), not by Kiro
- `.kiro/steering/*.md` (all four), `.kiro/settings/mcp.json`, `.kiro/agents/source-verifier.json` (Kiro auto-upgraded it to V3 format), `.kiro/agents/judge-qc.json`.
- `research/sources.md`: transcription of the 1541 page and Newton texts, the verified-differences list, and the per-passage plain-sense and interpretation lines.
- Source images in `assets/sources/` (downloaded from Wikimedia Commons; the Khunrath engraving resized to 2000 px).
- `README.md`, `LICENSE`, this file, `docs/` (screenshots, video script, QC prompt, accessibility audit).
- `docs/demo/sovereign-library-demo.mp4`: recorded by the research assistant with a headless-Chrome screencast of the live site, plus code cards rendered from the real repo files; assembled with ffmpeg. Captions are burned in; no narration or music. Click highlights and captions are overlays added only during recording.
- `.gitignore`.
- **Hand fix in code (one):** `src/provenance/mount.mjs` `loadJson` now retries twice. On the very first live load after deploy, the page showed the "candle flickered" ghost error once; a reload worked. Commit "Hand fix: retry data fetch…".
- **Hand fix in code (two):** `scripts/build-data.mjs` image caption for the 1541 page corrected to what verifier pass 2 actually saw ("Hortula=" at the foot, not a commentary start), with the matching regex in `test/models-unit.test.mjs`; `data/tablet.json` rebuilt. Also corrected two unverified details in `research/sources.md` (the "above the line" claim and "the only place he offers two words", which passage 7 contradicts).

- **Hand work, session 15–18 round (not Kiro):** committed the QC pass-2 report and logs; added `docs/promo.md` drafts; screenshot `docs/screenshots/deep-link-passage-3-live.png`; triggered the Render redeploy. Everything else in this round (citation/link code, tests, source-wording fixes, spec, README learners section) was written by Kiro in sessions 16-18, with the human only supplying the prompts.

- **Hand fixes after QC pass 3 (not Kiro):** the demo video was re-recorded from the live site and rebuilt with ffmpeg (now 2:49, adds the deep-link and citation segment, a fourth-spec card, and the corrected "318 tests passing" card; tools in `docs/demo/tools/`); README "four specs" and video length; `research/verification-log.md` current sections updated for the Hortula and ZB Zürich fixes; `docs/video-script.md` "As delivered" section. The Kiro CLI auto-edited `.kiro/agents/source-verifier.json` (a duplicate unrestricted fs_write rule plus a `.bak`) when the judge agent ran; that edit was reverted by hand. After pass 4 flagged it again, the root cause was fixed by hand: `write` was removed from `allowedTools` in `source-verifier.json` (the Kiro CLI was migrating it into an unrestricted `fs_write` rule at startup), so only the path-limited rule remains; the test in `test/source-wording.test.mjs` was updated, and repeated agent startups no longer dirty the file. `research/verification-log.md` current sections were rewritten after pass 4. Two trivial haiku startup checks (about 0.01 credit each) were not logged. **No QC pass was run after these last fixes**, so pass 4's Technological score of 8 is unconfirmed; the three pass-4 defects were fixed.


- **Hand work, papyrus-room restyle (not Kiro):** cropped and compressed the owner's ChatGPT concept art into `assets/art/*.webp` (text removed from the background crop; projector cut out of the limestone-chamber render). Wrote `/workspace/kiroween/design-decision.md` and ran the independent second-opinion reviewer. The restyle code, tests, CSS, credits, allow-list and docs listed in sessions 21–22 were written by Kiro. Screenshots in `docs/screenshots/before-*.png` and `papyrus-*.png` were captured by Kiro (task 15) or copied from the previous desktop/mobile shots. Live after-shots (`after-desktop.png`, `after-mobile-375.png`) were taken from https://sovereign-library.onrender.com after deploy `dep-dc87jkm7bikc738n3trg` (commit 1ab1d5b). The demo video was re-recorded from that live site with `docs/demo/tools/record.mjs` and assembled with ffmpeg; duration 2:48, 373 tests and five specs on the cards; captions only, no narration or music.

- **Hand fix, warm palette and visible papyrus (not Kiro):** Bridgett rejected the green/teal/emerald UI ("that green is disgusting") and could not see the papyrus. All emerald/teal UI colors were replaced with a warm umber, antique gold (#c9a24a), amber glow, parchment cream, and oxblood rubric palette. LUMINA's orb is pale gold/ivory. The limestone-room veil was lowered to 0.50 and header/intro/footer got umber scrims so text stays WCAG AA. The papyrus grain and torn edges were strengthened, and `assets/art/bg-chamber.webp` was remade with a milder blur so the room (window, stone, table) actually shows. Tests in `test/restyle-contrast.test.mjs` and `src/projector/colors.mjs` were updated. 373 tests still pass. Demo video was not re-recorded, pending her approval of the look.
- **Hand work, manuscript-room redo (not Kiro):** Bridgett said the CSS papyrus looked nothing like her ChatGPT "Papyrus Reading Room" design. The flat CSS pattern and wooden rollers were removed. The sheet is now `assets/art/papyrus-sheet.webp`, a golden-brown fibre texture built from the mockup's aged-patch colour with its baked-in fake handwriting removed (no mockup text is used as content), under an SVG displacement filter (`#papyrus-tear` in `index.html`) that roughens the outline into irregular torn edges. `assets/art/bg-chamber.webp` is the mockup's sunlit limestone room with its UI, papyrus, projector and bowl erased. Layout follows the mockup: slim header, the papyrus as the hero (passages scroll inside it on desktop), a bench under it with the brass projector at the lower left, its beam onto the sheet, and the controls beside it; the intro card is now a compact card above the projector panel. Tests updated: four art files (`build-data.mjs` IMAGES, `research/sources.md`, art tests), frozen visible-text order (the toolbar moved into the bench), `test/restyle-contrast.test.mjs` rewritten for the pale wall washes and papyrus ink contrast. 373 tests pass. Video not re-recorded yet.
- Live shots for the manuscript-room redo (deploy `dep-dc88k8gm7kps73dfdn60`, commit 7f1b9ad, live 3:14 PM CT): `docs/screenshots/manuscript-room-desktop.png`, `manuscript-room-desktop-passage.png`, `manuscript-room-mobile-375.png`, `manuscript-room-mobile-375-passage.png`, and the mockup beside the live app in `mockup-vs-live.png`.
## Everything else is Kiro's
All of `src/`, `scripts/`, `test/`, `styles/`, `index.html`, `favicon.svg`, `data/*.json` (generated by Kiro's builder from research/sources.md), `.kiro/specs/**`, `.kiro/hooks/**`.

## Notable Kiro behaviour (experimentation notes)
- Headless spec mode plans but will not execute tasks ("task executor refused… needs task 1.1 marked in progress"), so we ran one implementation session per spec in default mode.
- Three specs written in parallel assumed three different data schemas. We named `provenance-rights` canonical, and Kiro updated the other two designs to match.
- Steering truth rules worked: Kiro refused to add a copyrighted source even when asked (session 10), so the live hook test needed an explicit, sanctioned request (session 11).

Live warm-palette shots (this same change): taken from https://sovereign-library.onrender.com after deploy `dep-dc88angm7kps73dejfng` (commit e28a3a4, live at 2:54 PM CT). Files: `docs/screenshots/after-warm-desktop.png`, `after-warm-desktop-passage.png`, `after-warm-mobile-375.png`, `after-warm-mobile-375-passage.png`. Canonical `desktop.png` and `mobile-375.png` were updated to this look. The demo video was left as the earlier 2:48 cut pending look approval.
