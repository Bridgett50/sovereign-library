> **Historical report.** Scored before the manuscript-room redesign and before the rights rework of Dec 2, 2026 (removal of the Indiana transcription). It describes an earlier version of the app and is kept unchanged below as a record. Do not read it as a score of the current site.

# Independent QC report, pass 3

## Judgment basis

I judged the committed submission at `HEAD` (`887d029`) as an independent mock judge. I did not treat the prior report's score as evidence. I read `docs/qc-prompt.md`, `docs/qc-report-pass2.md`, the README, build report, source records, `.kiro/`, the new cite-and-link spec and logs, the screenshots, and the supplied MP4.

There is also workspace state outside that commit. The checkout contains an uncommitted edit to `.kiro/agents/source-verifier.json`, `.kiro/agents/source-verifier.json.bak`, and untracked `kiro-logs/qc-judge-3.*`. The uncommitted agent edit adds a second, unrestricted `fs_write` permission and makes one test fail. I report that separately below; I scored the committed submission, whose clean archive passes all tests.

## Score

| Official criterion | Score / 10 | Weight | Weighted contribution |
|---|---:|---:|---:|
| Potential Impact | 9 | 20% | 1.8 |
| Technological Implementation, including use of Kiro | 9 | 20% | 1.8 |
| Design | 9 | 20% | 1.8 |
| Innovation/Idea | 9 | 20% | 1.8 |
| Presentation | 8 | 20% | 1.6 |
| **Final total** | **44 / 50** | **100%** | **8.8 / 10** |

The product is stronger than pass 2 in practical usefulness. Deep links, copyable per-passage citations, the learner workflow, and the corrected source wording address the largest pass-2 gaps. The final video was not refreshed after those changes, so Presentation remains below 9.

## Verification and submission requirements

- **Committed tests:** I ran `node --test` from a temporary archive of `HEAD`: **318 passed, 0 failed, 0 skipped**. This avoids counting the uncommitted QC-3 edit as submission code.
- **Current checkout tests:** `node --test` reports **317 passed, 1 failed**. The failure is `test/source-wording.test.mjs`, because the dirty `.kiro/agents/source-verifier.json` has two `fs_write` rules, one unrestricted. The committed `HEAD` file has one rule limited to `research/verification-log.md` and passes.
- **Validator:** `node scripts/validate.mjs` passes in the current checkout: `The shelf is clean: allow-list, data and assets all check out.`
- **Live URL:** `curl -sSIL https://sovereign-library.onrender.com` returns HTTP 200. The deployed `src/main.mjs`, `src/projector/hash-controller.mjs`, `src/projector/deep-link.mjs`, `src/provenance/citation-model.mjs`, and `src/provenance/citation-block.mjs` contain the new functionality. `data/tablet.json`, `data/rights-allowlist.json`, and the 1541 image also return HTTP 200.
- **Fragment behavior:** `curl` cannot send a URL fragment to a server, so `curl https://sovereign-library.onrender.com/#passage-3` can verify the 200 response but cannot execute `#passage-3` in a browser. The local implementation, unit tests, the deployed JavaScript source, and `docs/screenshots/deep-link-passage-3-live.png` verify the intended client-side behavior. The controller parses `#passage-3`, selects, reveals, and does not write a second history entry.
- **Video:** `ffprobe` reports H.264 video, 1920x1080, 30 fps, **138.333333 seconds**, with no audio stream. It is under three minutes. `docs/video-script.md` now honestly says the MP4 is captions-only.
- **Required repository artifacts:** `.kiro/` is at the repository root and is tracked; `LICENSE` is MIT; the MP4 is tracked; the supplied app URL works.
- **Visual evidence:** `docs/screenshots/desktop.png`, `reveal.png`, `examine-1541-page.png`, `compare.png`, `deep-study.png`, `mobile-375.png`, the two truth-note images, and `deep-link-passage-3-live.png` show the product states claimed. `docs/video-contact-sheet.jpg` and extracted MP4 frames show the app path, the Kiro hook/source-verification cards, and the final card.

## Changes since pass 2

| Pass-2 finding or requested addition | Verification in pass 3 | Judgment |
|---|---|---|
| Stable passage links | `src/projector/deep-link.mjs`, `src/projector/hash-controller.mjs`, `test/deep-link.test.mjs`, `test/panel-links.test.mjs`, README “Cite and link”, and `docs/screenshots/deep-link-passage-3-live.png` | Fixed and tested. Invalid hashes use the ghost status; valid hashes select and reveal. |
| Copyable Chicago/MLA citations per passage | `src/provenance/citation-model.mjs`, `src/provenance/citation-block.mjs`, `test/citation-model.test.mjs`, `test/citation-block.test.mjs`, `test/copy-link.test.mjs`, and README | Fixed. The four layers are generated from the passage’s own locators; non-modern entries retain literal `accessed [date]`; clipboard failure has a labelled fallback box. |
| Learner/researcher workflow | README “For teachers and learners” and “Cite and link” sections | Fixed. The workflow is clearly labelled as suggested and explicitly says it was not tried with students or teachers. I give no credit for a nonexistent user study. |
| Petreius and catalogue wording | `research/sources.md`, generated `data/tablet.json`, `scripts/build-data.mjs`, the provenance specs, and `test/source-wording.test.mjs` | Fixed in the source of truth, generated data, specs, and user-facing data. The app now says only that the foot carries `Z` and `Hortula=`; it does not claim a commentary begins there. Unverified catalogue details are labelled and excluded from the app. |
| Large provenance live region | `src/provenance/provenance-panel.mjs` no longer puts `aria-live` on `.provenance-body`; `test/panels-unit.test.mjs` checks this; `docs/accessibility-audit.md` records the fix | Fixed structurally. It has not had a real screen-reader test. |
| Cite-and-link Kiro evidence | `.kiro/specs/cite-and-link/`, `kiro-logs/spec-cite-and-link.*`, and `kiro-logs/impl-6-cite-and-link.*` | Fixed and committed. The build report also records sessions 16 and 17. |
| Promotion material | `docs/promo.md` | Added, and explicitly marked “NOT posted”. |
| Source-verifier permissions | Committed `HEAD:.kiro/agents/source-verifier.json` has `write` in `allowedTools` and one allowed `fs_write` match for `research/verification-log.md` | Fixed in the committed submission. The dirty workspace copy reintroduces a duplicate unrestricted rule and is a separate current-checkout defect. |

## Criterion judgments

### Potential Impact — 9/10

> **Official question:** “Does the project make a credible case for solving a real problem for a real audience? ... How useful, intuitive, and accessible is it? Would someone actually use this?”
>
> **Relevant judge guidance:** “projects that outlive the hackathon: open source, reusable, useful to learners” and “simple and focused beats sprawling, with one clear path.”

The case is now credible and practical. `README.md` names curious readers, students, and researchers and identifies a real failure mode: the Emerald Tablet is often circulated as unsourced fragments with legend and fact blurred together. The app puts the 1541 witness, Newton’s English, Newton’s Latin copy in deep study, a project-owned modern rendering, provenance, rights, and labelled interpretations in one static MIT-licensed artifact.

The new “For teachers and learners” section is an actual reusable workflow rather than a generic audience claim. It tells a learner how to find passage 3, compare `meditatione` with “mediation”, cite the four layers, replace `accessed [date]`, share `#passage-3`, and distinguish documented statements from interpretations. The new deep link and citation code materially improve reuse. `test/deep-link.test.mjs`, `test/citation-model.test.mjs`, and `test/citation-block.test.mjs` exercise the workflow across all 15 passages and both styles. The live deep-link screenshot shows a real selected and revealed passage.

The product is focused. A visitor can choose one passage, ask LUMINA for a plain explanation, and examine the source page. The 375px screenshot and scripted audit show responsive controls, focus transitions, accessible names, reduced-motion handling, and no horizontal clipping. The audit is candid that no NVDA, JAWS, VoiceOver, or disabled-user session was performed. I do not convert that missing evidence into a fabricated usability claim.

This is a 9 rather than 10 because external use is still unobserved. There is no learner feedback, educator feedback, usage data, or accessibility-specialist review. The repository does not pretend otherwise, and those omissions do not invalidate the credible case required by this criterion.

### Technological Implementation, including use of Kiro — 9/10

> **Official question:** “How thoroughly and skillfully does the project use Kiro? Was there a thoughtful strategy to AI development? Was a variety of Kiro tools used impactfully? Does the project show a deep understanding of Kiro features? Was there experimentation?”
>
> **Relevant judge guidance:** “show Kiro itself on screen, with breadth of Kiro surfaces used with purpose.”

This remains a strong implementation. The committed repository contains four specs: the original `scroll-projector`, `lumina-guide`, and `provenance-rights` specs, plus the new `.kiro/specs/cite-and-link/` requirements, design, and tasks. Steering separates product truth, LUMINA’s voice, rights, and technical rules. Hooks run tests and guard writes. The custom source-verifier and judge agents, MCP settings, and raw implementation/spec transcripts are present.

The Kiro strategy has substance. The spec logs show failed and reconciled work rather than a cleaned-up success story. The build report records the failed DNS/MCP attempt, spec-mode task-execution limitation, schema reconciliation, steering refusal, rights-guard denial, and the new cite-and-link implementation. The video shows a rights hook refusing a copyrighted source, a source-verification log, and LUMINA steering. The implementation is testable without a framework: pure projector state, pure deep-link and citation models, deterministic offline LUMINA, generated data, rights validation, CSP/security scans, and 318 node tests.

The score is 9, not 10, because the final video does not show the new citation/deep-link implementation and the current dirty workspace can make the suite fail. The committed submission itself is green. The test architecture also does not replace a real browser history/clipboard session or assistive-technology evaluation; the specs explicitly identify those boundaries.

### Design — 9/10

> **Official question:** “Does the project deliver a complete, coherent product experience, not just a technical proof of concept? Is the design intuitive, polished, and intentional?”
>
> **Relevant judge guidance:** “simple and focused beats sprawling, with one clear path” and “a friendly ghost-guide UX with funny errors, scare then make it easy.”

This is a complete product, not just a data viewer. `docs/screenshots/desktop.png` shows a consistent night-library, parchment, gold, and emerald visual language. `reveal.png` shows the holographic reading state; `examine-1541-page.png` shows the source page, approximate passage region, provenance, and rights; `compare.png` and `deep-study.png` show distinct study states; `mobile-375.png` shows the narrow layout.

The “Where to start” path gives the visitor one clear action and demotes secondary routes until a passage is selected. LUMINA’s ghost errors, visible `Documented` / `Translation note` / `Interpretation` labels, focus movement, short status line, and reduced-motion behavior are intentional design decisions. The pass-2 live-region defect is actually removed from the code, rather than hidden by a screenshot.

The new citation block is coherent with the existing provenance panel. It uses native labelled controls, starts in Chicago, switches to MLA, and has a plain-text fallback when the clipboard is unavailable. The deep link stays in the toolbar rather than creating a second navigation model.

This is 9 rather than 10 because the experience is information-dense and accessibility validation remains scripted only. I found no evidence that the project has performed a real screen-reader or disabled-user evaluation, and I do not award that credit.

### Innovation/Idea — 9/10

> **Official question:** “How creative and novel is the concept ... Are any unusual technologies or public resources (like datasets) leveraged or combined in a unique way?”
>
> **Relevant judge guidance:** “something wickedly creative that actually works.”

The idea fits Resurrection directly: an ancient scroll becomes a working interface rather than a scanned document. The projector is more than decoration. A reader selects, reveals, enlarges, examines a source-page region, compares layers, switches to deep study, asks a deterministic ghost guide, copies a stable link, and copies citations.

The unusual combination is effective: a public-domain 1541 page image, Newton’s manuscript witnesses, a source-generated data file, rights metadata, approximate visual location, a deterministic fact/interpretation guide, and a cinematic hologram metaphor. The two truth notes turn textual criticism into memorable interaction. The project does not fabricate a new historical discovery; it makes the difference visible and reusable.

This is 9 rather than 10 because the underlying witnesses are known public resources and the novelty is in combination and execution, not a new dataset or scholarly finding. The central artifact nevertheless works and feels specific to its source.

### Presentation — 8/10

> **Official question:** “Does the video clearly demonstrate the project working end-to-end? ... what problem is solved, who it's for, and why it matters? ... creative and memorable?”
>
> **Relevant judge guidance:** “show the project working in the first 10-15 seconds.” The other relevant guidance is to keep one clear path and show Kiro surfaces used with purpose.

The video gets important basics right. The app is on screen immediately. The path is clear and memorable: select and reveal, enlarge and examine the 1541 page, meet LUMINA, see `meditatione` versus “mediation”, see that “as above, so below” is absent, switch to deep study, then see the Kiro hook and verification work. `ffprobe` confirms 2:18.33, 1920x1080 H.264, under the three-minute limit. The video is captions-only with no unlicensed music, and `docs/video-script.md` now describes that honestly. The contact sheet and extracted frames show the app, a hook refusal, verification output, LUMINA steering, and the final end card.

The final artifact is not fully presented end-to-end. The video predates the cite-and-link implementation: the contact sheet does not show a `#passage-3` address/deep-link action or the new Chicago/MLA per-passage citation block and copy/fallback behavior. The final end card still says **“240 tests passing”**, while the current committed test suite has 318 passing tests. The previous pass’s video was accurate at 240; the repository changed afterward without refreshing the video. The script’s “full citations” wording therefore promises more than the rendered demo visibly demonstrates.

**Fixes required to reach 9+:**

1. Re-record or edit the MP4 from the current deployed build. Keep the successful first 10–15 seconds, but add a short current-build segment showing `#passage-3` opening revealed, Copy link, Examine, the Chicago/MLA choice, and Copy citation or its clipboard fallback.
2. Replace the stale “240 tests passing” end-card claim with “318 tests passing” after rerunning the suite, or remove the number and say “tests passing”. Keep the duration under three minutes.
3. Update `docs/video-script.md` timestamps and captions to match the final edit. It already correctly identifies the artifact as captions-only; the missing part is coverage of the new feature and the current count.

## Defects and evidence gaps

These are all defects found in this pass. I distinguish product defects from evidence limitations so that the report does not demand invented studies.

1. **The submitted video has a stale test count.** Its final card says `240 tests passing`; committed `HEAD` passes 318. This is a concrete honesty defect in the presentation artifact. Fix by re-recording/editing the card or removing the count.

2. **The submitted video omits the final cite-and-link feature.** The code, tests, README, screenshot, and deployed source prove the feature exists, but the video does not visibly demonstrate it. This is why Presentation is 8. Fix with a short current-build insert as specified above.

3. **README Kiro feature count is stale.** `README.md` says “Three specs: `scroll-projector`, `lumina-guide` and `provenance-rights`”, but `.kiro/specs/cite-and-link/` is now a fourth spec and `BUILD-REPORT.md` records it as session 16. Update the README to say four specs and mention cite-and-link. This is small, but it fails the requested honesty check against the repository.

4. **The verification log retains stale current-sounding follow-up text.** `research/verification-log.md` begins with a current Pass 2 summary, but its current “Not verified” bullet still says `sources.md` claims the page ends with the start of a Hortulanus commentary, even though `research/sources.md` and `data/tablet.json` now contain the corrected `Z`/`Hortula=` wording. The Pass 2 follow-up still tells the owner to reword that sentence, although it was reworded. The historical appendix is correctly marked as superseded, but these current sections should be updated or moved into history. Fix the log so its current summary and follow-ups describe the repository as it is now.

5. **The handed checkout fails one test because of an uncommitted agent-config edit.** The dirty `.kiro/agents/source-verifier.json` contains both the correct restricted rule and a second unrestricted `fs_write` rule. `test/source-wording.test.mjs` fails with the extra `undefined` match. `.kiro/agents/source-verifier.json.bak` is also untracked. Fix by restoring the committed single restricted rule, removing the backup, and rerunning `node --test`. This does not describe committed `HEAD`, which passes 318/318, but it is a real defect in the checkout I received.

6. **The “every Kiro session is committed” claim is false for the current checkout.** `README.md` and `BUILD-REPORT.md` say every Kiro transcript is committed, while `kiro-logs/qc-judge-3.jsonl` and `.err` are untracked here. These are this QC run’s artifacts, not build evidence I used for product credit. Fix by committing them and adding pass 3 to the build report, or qualify the claim to the committed build and prior QC sessions. The committed repository does correctly contain the cite-and-link spec and implementation logs and the pass-1/pass-2 judge logs.

7. **Accessibility evidence remains limited to scripted checks.** `docs/accessibility-audit.md` explicitly says no real screen-reader session, disabled-user test, or assistive-technology run was done. The code has good structural evidence and the audit is honest, so this is an evidence boundary, not a falsely claimed study. No fabricated test should be added. A future real audit would strengthen the claim, but it is not required to pretend that one happened.

8. **External impact evidence is absent by design and disclosed.** There is no learner study, educator feedback, learning-outcome evidence, or usage telemetry. README says the lesson flow has not been tried and makes no learning-outcome claim. I gave no credit for such evidence and do not call its absence a data-integrity failure. The product still earns 9 for a credible, reusable case rather than for proven adoption.

## Bottom line

The committed product is working, source-conscious, unusually well-tested, visually coherent, and substantially more reusable than in pass 2. The main remaining submission problem is synchronization: the repository gained deep links and citations, but the video and one README sentence did not catch up, and the research log retains stale follow-up wording. Refreshing the video and correcting those records would make a 9+ presentation and a more honest final package.
