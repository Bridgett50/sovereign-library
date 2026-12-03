> **Historical report.** Scored before the manuscript-room redesign and before the rights rework of Dec 2, 2026 (removal of the Indiana transcription). It describes an earlier version of the app and is kept unchanged below as a record. Do not read it as a score of the current site.

# Independent QC report, pass 2

## Judgment basis

I re-judged the repository from scratch at `HEAD` as an independent mock judge. I did not give credit for planned work that the repository could not demonstrate. I read the prior report at `docs/qc-report-pass1.md`, the current source, data, specs, steering, hooks, agents, settings, research log, build report, screenshots, and video evidence. I also checked the supplied deployment URL.

The repository has two untracked files, `kiro-logs/qc-judge-2.jsonl` and `kiro-logs/qc-judge-2.err`. I treated them as workspace artifacts, not as committed submission evidence. The report below cites committed files unless it explicitly says otherwise.

## Score

| Official criterion | Score / 10 | Weight | Weighted contribution |
|---|---:|---:|---:|
| Potential Impact | 8 | 20% | 1.6 |
| Technological Implementation, including use of Kiro | 9 | 20% | 1.8 |
| Design | 9 | 20% | 1.8 |
| Innovation/Idea | 9 | 20% | 1.8 |
| Presentation | 9 | 20% | 1.8 |
| **Total** | **44 / 50** | **100%** | **8.8 / 10** |

The pass-1 score was 8.0/10. The committed video, clearer first-run path, mobile evidence, accessibility audit, and second verification pass are real improvements. The remaining defects below prevent a higher impact score and prevent a perfect submission.

## Verification and submission requirements

- `node --test`: **240 passed, 0 failed, 0 skipped**. The result includes projector state, LUMINA, provenance, rights, asset correspondence, security, focus/path, and property tests.
- `node scripts/validate.mjs`: **passed**, with `The shelf is clean: allow-list, data and assets all check out.`
- `curl -I -L https://sovereign-library.onrender.com`: **HTTP/2 200**.
- `docs/demo/sovereign-library-demo.mp4` is tracked. `ffprobe` reports H.264 video at 1920x1080, 30 fps, duration **138.333333 seconds**, or 2:18.33. It is under the three-minute requirement.
- The MP4 contains a video stream and no audio stream. `BUILD-REPORT.md:31` says this is intentional: captions are burned in and there is no narration or music.
- `.kiro/` is at the repository root, 21 `.kiro` files are tracked, and `.gitignore` does not exclude it.
- `LICENSE` is the MIT license, an OSI-approved license.
- The submitted URL, repository URL, MIT license, and `240 tests passing` appear on the video's final end card. The video contact sheet shows the app path, the Kiro steering and hook cards, the verification log card, and the end card in `docs/video-contact-sheet.jpg`.

## Criterion judgments

### Potential Impact — 8/10

> **Official question:** “Does the project make a credible case for solving a real problem for a real audience? ... How useful, intuitive, and accessible is it? Would someone actually use this?”

> **Relevant judge guidance:** “projects that outlive the hackathon: open source, reusable, useful to learners” and “simple and focused beats sprawling, with one clear path.”

This makes a credible learner-facing case. `README.md:11` names curious readers, students, and researchers and identifies the problem as unsourced fragments that blur legend and fact. The product puts the 1541 Latin, Newton's English, a project-owned modern rendering, provenance, rights, and labelled interpretations in one reusable MIT-licensed artifact. `research/sources.md`, `data/tablet.json`, and the provenance UI give a learner a way to see the evidence rather than only consuming a famous quotation. The two truth notes are especially useful teaching moments: `docs/screenshots/truth-note-meditatione.png` shows `meditatione` versus Newton's “mediation,” and `docs/screenshots/truth-note-as-above.png` shows that the familiar phrase is not in either witness.

The product is focused. The first-run cue in `index.html` and the path tests in `test/qc-pass1-path-focus.test.mjs` establish “Choose a passage, LUMINA explains, Examine the 1541 page.” The local run instructions require no build, dependencies, keys, or account. The app is static, open source, and usable offline after its same-origin assets load.

An 8 is appropriate because usefulness is asserted rather than demonstrated with users. There is no learner task study, educator feedback, usage data, or concrete lesson/citation workflow. There is also no copyable citation or stable passage link for someone reusing the artifact in teaching or research. Accessibility has strong structural and scripted evidence, but `docs/accessibility-audit.md:19` expressly says that no real screen-reader session or test with disabled users was performed. The unresolved source wording documented below also weakens trust in the central research use case.

**Fixes required to reach 9+:**

1. Test the stated audience with a small, documented task study. For example, have learners find the passage-3 translation difference and cite its two witnesses, record completion and confusion points, and include the results or clearly labelled feedback in the repository.
2. Add a reusable learner/researcher affordance, such as a stable passage URL and a copyable citation/source card. Test it in the same task walkthrough.
3. Complete a real screen-reader audit and a test with disabled users or an accessibility specialist. Resolve all findings, including the provenance live-region issue described below.
4. Correct or qualify every unresolved research statement in `research/sources.md`, `data/tablet.json`, and the canonical specs before presenting the shelf as a trustworthy teaching source.

### Technological Implementation, including use of Kiro — 9/10

> **Official question:** “How thoroughly and skillfully does the project use Kiro? Was there a thoughtful strategy to AI development? Was a variety of Kiro tools used impactfully? Does the project show a deep understanding of Kiro features? Was there experimentation?”

> **Relevant judge guidance:** “show Kiro itself on screen, with breadth of Kiro surfaces used with purpose.”

This is the strongest criterion. The repository contains three spec-mode artifacts under `.kiro/specs/scroll-projector/`, `.kiro/specs/lumina-guide/`, and `.kiro/specs/provenance-rights/`, each with EARS requirements, a design, correctness properties, and task checklists. `.kiro/steering/` separates product truth rules, LUMINA voice, rights, and technical constraints. `.kiro/hooks/rights-guard.json` and `.kiro/hooks/run-tests.json` demonstrate a rights validator before writes and tests after writes. `.kiro/settings/mcp.json` and `.kiro/agents/source-verifier.json` show MCP and a custom research agent. `.kiro/agents/judge-qc.json` shows a separate mock-judge agent restricted to the QC report path.

The strategy was not merely cosmetic. `BUILD-REPORT.md:39-42` records a failed spec-mode execution, schema reconciliation between three specs, a blocked fetch attempt, a steering refusal, and a sanctioned rights-guard denial. The committed logs contain spec, implementation, agent, and hook-demo sessions. The actual video shows `.kiro/steering/lumina-voice.md` at about 90 seconds, the rights guard and its denial at about 105 seconds, and the verification log at about 120 seconds. That directly satisfies the guidance to show Kiro surfaces used for a purpose.

The implementation is unusually testable for a static visual project. The 240 passing tests cover deterministic offline LUMINA composition, projector invariants, source/rights parity, malformed-data rejection, asset correspondence, CSP/security scans, focus transitions, and mobile path behavior. The code supports the claimed architecture: `src/lumina/lumina.mjs` is pure and deterministic; `src/projector/projector-state.mjs` contains state logic without DOM access; `src/provenance/mount.mjs` loads only same-origin data; and `scripts/validate.mjs` enforces the allow-list.

I award 9 despite the configuration and transcript defects below. The Kiro surface breadth is purposeful and backed by working artifacts. I do not award 10 because the source-verifier permissions are internally unclear, the pass-2 transcript is not committed, and the research/spec records are not fully reconciled.

### Design — 9/10

> **Official question:** “Does the project deliver a complete, coherent product experience, not just a technical proof of concept? Is the design intuitive, polished, and intentional?”

> **Relevant judge guidance:** “simple and focused beats sprawling, with one clear path” and “a friendly ghost-guide UX with funny errors, scare then make it easy.”

This is a complete product experience rather than a technical demo. `docs/screenshots/desktop.png` shows a coherent night-library, parchment, gold, and emerald visual language. `reveal.png` shows the projector as a usable three-layer reading view. `examine-1541-page.png` shows the source page, an approximate highlighted region, locator, provenance, and rights. `compare.png`, `deep-study.png`, and the two truth-note screenshots show distinct study modes. `mobile-375.png` demonstrates the narrow layout.

The pass-1 usability fix is visible: `index.html` now mounts a “Where to start” path, the primary button is “Begin with passage 1,” secondary routes are demoted until a passage is selected, and `test/qc-pass1-path-focus.test.mjs` checks that behavior. `docs/accessibility-audit.md:7-17` records focus order, accessible names, transition focus, a 375px layout check, reduced motion, and no horizontal clipping. The ghost strings and labels follow `.kiro/steering/lumina-voice.md`, while the native controls and focus code are exercised by tests.

The design earns 9 because it is visually distinctive, intentional, and now gives a first-time visitor a clear path. It is not a 10: the interface remains information-dense, and the accessibility evidence is scripted rather than a real screen-reader evaluation. The provenance panel also has a full content live region, described under defects, that is inconsistent with the audit's “one short polite status line” claim.

### Innovation/Idea — 9/10

> **Official question:** “How creative and novel is the concept ... Are any unusual technologies or public resources (like datasets) leveraged or combined in a unique way?”

> **Relevant judge guidance:** “something wickedly creative that actually works.”

The project uses the Resurrection category directly. It brings an old text back as a living parchment scroll, then gives that scroll a projector that reveals, enlarges, examines, and compares witnesses. The unusual combination is strong: a public-domain 1541 page image, Newton's manuscript transcription, a generated source-grounded data file, approximate source-region highlighting, and a deterministic ghost guide that labels `Documented`, `Translation note`, and `Interpretation`.

The concept is not just a visual metaphor. `src/projector/projector-state.mjs`, the view-model tests, and the screenshots show that the core interaction works. The “meditatione”/“mediation” and “as above, so below” checks turn scholarly differences into memorable interaction. LUMINA's funny errors and “scare me, then make it easy” voice are a well-matched UX treatment rather than an unrelated chatbot layer.

This is a strong 9. It is not a 10 because the underlying historical witnesses are known public resources and the novelty comes from their combination and execution, not a new scholarly discovery.

### Presentation — 9/10

> **Official question:** “Does the video clearly demonstrate the project working end-to-end? ... what problem is solved, who it's for, and why it matters? ... creative and memorable?”

> **Relevant judge guidance:** “show the project working in the first 10-15 seconds.” The forwarded guidance also emphasizes a focused path and showing purposeful Kiro surfaces.

The previous report's major presentation defect is fixed. The actual committed video is present, below three minutes, and not merely a script. `ffprobe` gives 138.333333 seconds. The contact sheet at `docs/video-contact-sheet.jpg` shows the app immediately, then the intended path: select and reveal, examine the 1541 page, LUMINA, the two truth notes, compare/deep study, Kiro steering, the rights hook denial, the verification log, and the final end card. The app is visible in the opening frames, well inside the first 10–15 seconds. The end card gives the live URL, GitHub URL, MIT, source summary, owner, and `240 tests passing`.

`docs/video-script.md` is a focused 2:40 plan and matches the sequence actually represented in the contact sheet. The first path is memorable: the projected text leads to a concrete textual surprise, then the source image explains where it came from. The Kiro segment shows purposeful breadth instead of a generic “AI built this” claim. Burned-in captions make the silent video understandable, and the absence of music avoids a rights problem. `BUILD-REPORT.md:31` accurately discloses the lack of narration.

The video earns 9. The remaining presentation defect is that the script is written as spoken narration, while the actual MP4 has no audio stream. Captions are an acceptable substitute here and the video remains understandable, but the script and artifact should describe the same delivery method. I also do not award 10 because code-card readability at video scale and the lack of spoken explanation leave less room for nuance than the script promises.

## Pass-1 defect disposition

| Pass-1 defect | Status in pass 2 | Evidence |
|---|---|---|
| README used `LIVE_URL` instead of the working deployment URL | **Fixed** | `README.md:9` now names `https://sovereign-library.onrender.com` and the repository URL. |
| Required video was absent | **Fixed** | Tracked `docs/demo/sovereign-library-demo.mp4`; 138.333333 seconds; `docs/video-contact-sheet.jpg`; `BUILD-REPORT.md:31`. |
| README literally said there were no runtime network calls | **Fixed** | `README.md:67` now says no external/model/API calls and accurately allows same-origin static data and images; `src/provenance/mount.mjs:15` uses same-origin fetch. |
| Pass-1 verification log had not checked the 1541 page or the two headline truth claims | **Fixed, with residual stale records** | `research/verification-log.md:7-24` records pass 2, 11 MATCH/4 MINOR, `meditatione`, and the absence of the popular phrase. The old pass-1 section is explicitly marked superseded, but unresolved wording remains in the source and specs. |
| Khunrath rights wording overstated a plain public-domain claim and omitted the full citation | **Fixed in the app** | `data/rights-allowlist.json:19`, `data/tablet.json:1211-1214`, `README.md:59`, `test/khunrath-rights.test.mjs`, and the UI now use the US-only Houghton wording and `Typ 620.09.482, Houghton Library, Harvard University`. |
| Source-verifier tools and permissions were inconsistent | **Not fixed** | `.kiro/agents/source-verifier.json:6-19` still lists `write` in `tools`, omits it from `allowedTools`, yet grants write permissions and documents that the agent writes the log. |
| Accessibility had only structural intent and no real path audit | **Partially fixed** | `docs/accessibility-audit.md:3-17` adds scripted Chrome focus, names, layout, reduced-motion, and transition checks. Its line 19 still says no real screen-reader or disabled-user test was performed. |
| Unsupported historical absolutes appeared in README/script | **Fixed** | The README now says “Long before screens, the scroll was how knowledge travelled,” and the script no longer claims centuries of alchemists or the first portable information technology. |
| The pass-1 judge transcript was not tracked | **Fixed for pass 1** | `git ls-files` shows `kiro-logs/qc-judge-1.jsonl` and `.err`; commit `b08fc7e` added them. A new instance of the same completeness problem exists for the untracked pass-2 logs, described below. |

## Defects and honesty check

These are all defects found in this pass. Some are quality gaps rather than failures of the core interaction.

1. **The Petreius caption still overstates what the image proves.** `research/verification-log.md:253` says the image supports only a signature `Z` and catchword `Hortula=`, with no commentary text on this page, and recommends rewording at line 272. Yet `research/sources.md:12` says it is “the start of the next text, a Hortulanus commentary,” and `data/tablet.json:1204` says “the start of a Hortulanus commentary.” `BUILD-REPORT.md:34` claims this caption was corrected to “not a commentary start,” which is contradicted by the committed generated data. The canonical `.kiro/specs/provenance-rights/requirements.md:162` and `.kiro/specs/provenance-rights/design.md:378` also retain the old claim. Fix the source, generated data, specs, and tests to say only what is visible: the foot carries `Z` and `Hortula=`; this build does not use the following text.

2. **The Petreius holding-library wording is stronger than the verification record.** `research/verification-log.md:20,111,114` says “ZB Zürich” is inferred from the viewer host, not stated on the Commons page. `README.md:57`, `data/rights-allowlist.json:7`, and `data/tablet.json:1201` present “ZB Zürich” as an established source/holding credit. Either verify the holding institution directly or qualify the wording as an inference and update all generated/UI copies.

3. **The source-verifier agent's declared tool surface is contradictory.** `.kiro/agents/source-verifier.json:3-19` calls the agent read-only, includes `write` in `tools`, excludes `write` from `allowedTools`, and separately grants `fs_write` for the exact log path. The build report and verification log show that it did write. Make the configuration internally truthful, preferably by explicitly allowing `write` while retaining the single allowed path, or remove write capability and describe the actual human handoff.

4. **The repository's “every Kiro session is committed” claim is false for the current QC run.** `README.md:40` and `BUILD-REPORT.md:4` say every session transcript is committed, but `kiro-logs/qc-judge-2.jsonl` and `.err` are untracked in the current checkout. The original pass-1 transcript is now tracked, so that pass-1 defect is fixed; pass 2 creates a new instance. Commit the pass-2 logs, add them to the build report/session table, and update the credits, or qualify the claim to “all build and pass-1 QC sessions.”

5. **Accessibility completion is still overstated if interpreted as a completed user audit.** `docs/accessibility-audit.md:3-17` is good scripted evidence, but line 19 explicitly says no NVDA, JAWS, VoiceOver, or disabled-user test was performed. The product steering file treats accessibility as a requirement, not optional polish. The audit should state “automated/scripted audit” in its title and a real assistive-technology pass should precede a stronger accessibility claim.

6. **The provenance panel creates a large live region contrary to the audit summary.** `src/provenance/provenance-panel.mjs:81` sets `aria-live="polite"` on `.provenance-body`, which is replaced with a heading, source lists, citations, and passage text. `docs/accessibility-audit.md:15` says there is one short polite status line and that LUMINA is not one large live region, but it does not mention this second large live region. Remove `aria-live` from the full provenance body and use the existing short status or focus transition to announce the view. Add a real assistive-technology test for the result.

7. **The research log has stale, confusing superseded material.** The top of `research/verification-log.md` is current, but lines 34-39 retain the old “I did not open or read the page image” wording and lines 123-127 retain a follow-up that pass 2 completed. The log labels the section as pass-1 status, so this is not a false current result, but it increases the chance that a reader quotes the wrong conclusion. Move old material into a clearly dated appendix or remove the superseded claims.

8. **The canonical specs were not reconciled with the pass-2 verification.** In addition to the Hortula claim above, `.kiro/specs/lumina-guide/tasks.md` still says the verification log “has not been updated” in its notes, even though it now has a pass-2 section. Update the specs/tasks and rerun the relevant generated-data tests after the source correction.

9. **The source record contains details the verifier still marks open.** `research/sources.md:21-22` states the “ffrench Bibliotheque,” Charles Angot, 1672, and Zetzner details. `research/verification-log.md:102` says the normalized text only partly supports this and that “Zetzner,” “Charles Angot,” and “1672” did not appear in the page read; lines 21 and 127 leave these checks open. Verify them against the stated catalogue/diplomatic source or label them as unverified and keep them out of user-facing fact claims.

10. **The video script and rendered video describe different delivery modes.** `docs/video-script.md` has a “Narration (spoken)” column with a full spoken script. `ffprobe` finds no audio stream, and `BUILD-REPORT.md:31` says there is no narration. The caption-led video still communicates the path, so this is not a presentation failure, but update the script to call the narration column “caption/audio copy” or record and disclose narration.

11. **Impact evidence remains aspirational.** `README.md:11` names a real audience and problem, but the repository contains no user feedback, learning outcome, task completion data, or reuse example. This is the main reason Potential Impact remains 8 rather than 9.

## Requirements disposition

| Requirement | Result |
|---|---|
| Root `.kiro/` present and not gitignored | **Pass** |
| OSI license | **Pass**, MIT license present |
| Working app URL | **Pass**, supplied Render URL returned HTTP 200 |
| Video under three minutes | **Pass**, 138.333333 seconds |
| Video captions and end-to-end path | **Pass**, contact sheet shows app path, Kiro evidence, and end card |
| Automated tests | **Pass**, 240/240 |
| Rights/data validator | **Pass**, clean output |
| Honest source and verification presentation | **Needs correction**, Hortula, holding-library, open-source-record, and stale-spec defects above |
| Accessibility evidence | **Partial**, scripted audit passes; real screen-reader and disabled-user testing remains undone |
| Presentation readiness | **Pass**, with the silent-script mismatch noted above |
