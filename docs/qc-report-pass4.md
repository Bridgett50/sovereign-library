> **Historical report.** Scored before the manuscript-room redesign and before the rights rework of Dec 2, 2026 (removal of the Indiana transcription). It describes an earlier version of the app and is kept unchanged below as a record. Do not read it as a score of the current site.

# Independent QC report, pass 4

## Judgment basis

I judged the repository as received in this checkout. I read `docs/qc-prompt.md`, `docs/qc-report-pass3.md`, `README.md`, `BUILD-REPORT.md`, `docs/video-script.md`, `research/verification-log.md`, the `.kiro/` configuration, the tracked screenshots, the delivered MP4, and the available session logs. I did not treat the prior report as proof.

I also checked a clean archive of `HEAD` (`7add17f`). That committed archive passes 318/318 tests and the validator. The checkout itself is not clean: the current Kiro judge session has modified `.kiro/agents/source-verifier.json` and created `.kiro/agents/source-verifier.json.bak`, and the current test run is therefore 317 passed, 1 failed. I score the checkout as received and report the clean-`HEAD` result separately rather than silently discarding the defect.

## Score

| Official criterion | Score / 10 | Weight | Weighted contribution |
|---|---:|---:|---:|
| Potential Impact | 9 | 20% | 1.8 |
| Technological Implementation, including use of Kiro | 8 | 20% | 1.6 |
| Design | 9 | 20% | 1.8 |
| Innovation/Idea | 9 | 20% | 1.8 |
| Presentation | 9 | 20% | 1.8 |
| **Final total** | **44 / 50** | **100%** | **8.8 / 10** |

The pass-3 presentation defects are fixed in the committed submission. The remaining score reduction is for the current dirty agent configuration, the resulting failed current test, and stale verification documentation.

## Submission and verification checks

- **Working URL:** `curl -sSIL https://sovereign-library.onrender.com` returned HTTP 200. The app URL in `README.md` is valid.
- **Required files:** `.kiro/` exists at repository root and is tracked in the committed archive. `LICENSE` is MIT. The MP4 is tracked.
- **Clean committed archive:** running `node --test` and `node scripts/validate.mjs` in a fresh `git archive HEAD` produced **318 passed, 0 failed** and `The shelf is clean: allow-list, data and assets all check out.`
- **Current checkout:** `node --test` produced **318 tests, 317 passed, 1 failed**. The failure is `test/source-wording.test.mjs:74`, because the current source-verifier config has a second unrestricted `fs_write` rule. `node scripts/validate.mjs` still passes.
- **Video metadata:** `ffprobe` reports H.264, 1920x1080, 30 fps, 5,062 frames, **168.733333 seconds** (2:48.73), and no audio stream. It is under the three-minute limit.
- **Video content:** I extracted frames at 0, 10, 30, 60, 80, 100, 120, 135, 150, and 165 seconds with `ffmpeg` to `/tmp/sovereign-video-*.png`. The frames and `docs/video-contact-sheet.jpg` show the app immediately, the passage/reveal/examine path, the deep-link and citation segment, the Kiro evidence cards, the verification log, and the final card reading `318 tests passing`.
- **Script honesty:** `docs/video-script.md` says the MP4 is captions-only and its “As delivered” section matches the observed sequence: app through 1:15, deep link/citation from 1:15–1:40, and Kiro evidence through 2:49. The previous stale `240 tests passing` card is gone.
- **README count:** `README.md:80` now says there are four specs and names `cite-and-link`. This pass-3 defect is fixed.
- **Session logs:** `kiro-logs/qc-judge-4.jsonl` exists but is untracked in this checkout. Its companion `kiro-logs/qc-judge-4.err` explicitly records that the Kiro CLI upgraded `source-verifier.json` and saved the original as `.bak`. This is useful evidence of what happened, but it is not committed evidence.

## Criterion judgments

### Potential Impact — 9/10

> **Official question:** “Does the project make a credible case for solving a real problem for a real audience? ... How useful, intuitive, and accessible is it? Would someone actually use this?”
>
> **Relevant judge guidance:** projects should “outlive the hackathon: open source, reusable, useful to learners”; “simple and focused beats sprawling, with one clear path.”

`README.md` identifies a specific audience: curious readers, students, and researchers who encounter the Emerald Tablet as unsourced fragments. It gives a concrete problem, the blending of legend and fact, and offers a focused remedy: 1541 Latin, Newton’s English, a project-owned modern rendering, source-page evidence, provenance, rights, labelled notes, and a deep-study mode.

The learner workflow in `README.md` is unusually concrete. It tells a reader how to find passage 3, compare `meditatione` with “mediation”, inspect the source, cite all four layers, share `#passage-3`, and distinguish documented fact from interpretation. `test/deep-link.test.mjs`, `test/citation-model.test.mjs`, `test/citation-block.test.mjs`, and `docs/screenshots/deep-link-passage-3-live.png` provide implementation evidence for that reusable path. `docs/screenshots/mobile-375.png` supplies narrow-screen evidence.

The README is candid that the lesson flow has not been tried with students or teachers and that there are no learning-outcome claims. There is also no usage data or external user feedback. I do not invent credit for either. The static MIT-licensed app still makes a credible case for reuse, so this remains a 9.

### Technological Implementation, including use of Kiro — 8/10

> **Official question:** “How thoroughly and skillfully does the project use Kiro? Was there a thoughtful strategy to AI development? Was there a variety of Kiro tools used impactfully? Does the project show a deep understanding of Kiro features? Was there experimentation?”
>
> **Relevant judge guidance:** “show Kiro itself on screen, with breadth of Kiro surfaces used with purpose.”

The committed product shows substantial Kiro use. `.kiro/specs/` contains four specs, including the tests-first `cite-and-link` spec. `.kiro/steering/` separates product truth, LUMINA’s voice, rights, and technical constraints. `.kiro/hooks/` contains the rights guard and test hooks. `.kiro/agents/` contains the source verifier and judge agent, `.kiro/settings/mcp.json` records the fetch MCP, and `kiro-logs/` contains spec, implementation, verification, and QC evidence. `BUILD-REPORT.md` records failed MCP/DNS work, reconciliation, and the implementation sequence. The video visibly shows the spec, steering, hook refusal, custom agent/MCP, and verification log.

The implementation itself is disciplined: pure projector state, deterministic offline LUMINA, generated source data, allow-list validation, deep-link and citation models, CSP/security tests, and 318 tests in clean `HEAD`.

The checkout defect is material. `git diff -- .kiro/agents/source-verifier.json` is not clean. It adds an unrestricted `fs_write` permission after the intended rule limited to `research/verification-log.md`, changes the Kiro-upgrade fingerprints, and leaves an untracked `.kiro/agents/source-verifier.json.bak`. The current test fails because `test/source-wording.test.mjs` finds two permission entries instead of one. The logged cause is `kiro-logs/qc-judge-4.err`, which says the judge-agent startup performed the upgrade. The committed archive has the restricted single rule, so this is a current-checkout/configuration defect rather than evidence that the shipped app code is broken. It nevertheless fails the requested clean-diff confirmation and prevents a 9 in this pass.

**Fixes required to reach 9+:** restore `.kiro/agents/source-verifier.json` to the committed single restricted `fs_write` rule, remove `.kiro/agents/source-verifier.json.bak`, and rerun `node --test` until the checkout reports 318 passed and 0 failed. Decide whether QC session logs are submission artifacts: either commit the relevant log files and document them, or qualify README’s “Every Kiro session ... is committed” claim to the build sessions only. Keep the permissions and logs synchronized after any Kiro-agent startup.

### Design — 9/10

> **Official question:** “Does the project deliver a complete, coherent product experience, not just a technical proof of concept? Is the design intuitive, polished, and intentional?”
>
> **Relevant judge guidance:** “simple and focused beats sprawling, with one clear path” and “a friendly ghost-guide UX with funny errors, scare then make it easy.”

This is a complete artifact, not a data dump. `docs/screenshots/desktop.png`, `reveal.png`, `examine-1541-page.png`, `compare.png`, `deep-study.png`, `truth-note-meditatione.png`, and `truth-note-as-above.png` show a consistent night-library, parchment, gold, emerald, and hologram language. The interface has a clear select → LUMINA → examine path, then exposes compare and deep study without losing the main artifact. The mobile screenshots show a responsive version rather than a desktop-only composition.

LUMINA follows the intended tone and labels statements as `Documented`, `Translation note`, or `Interpretation`. The source page, rights, citation controls, deep link, clipboard fallback, and visible status messages fit the same provenance-first product. The current tests cover focus movement, reduced motion, contrast, target size, and no horizontal overflow. `docs/accessibility-audit.md` explicitly says those are scripted checks and that no real screen-reader or disabled-user session was performed. That disclosure is honest; I do not demand fabricated accessibility evidence.

The information density and the absence of a real assistive-technology review keep this at 9 rather than 10. No fix is required to reach 9.

### Innovation/Idea — 9/10

> **Official question:** “How creative and novel is the concept ... Are any unusual technologies or public resources (like datasets) leveraged or combined in a unique way?”
>
> **Relevant judge guidance:** “something wickedly creative that actually works.”

The Resurrection category is addressed directly: an ancient scroll becomes a working interface with a projector beam, holographic reading state, source-page examination, aligned witnesses, and a ghost guide. The unusual combination of public-domain primary-source material, Newton’s manuscript witnesses, source-generated data, rights metadata, visual line-region mapping, deterministic fact/interpretation labels, stable links, and citations is specific and functional.

The two truth notes make textual criticism memorable rather than decorative. The app makes `meditatione` versus Newton’s “mediation” visible and shows that “as above, so below” is absent from both witnesses. `research/verification-log.md`, `data/tablet.json`, the truth-note screenshots, and the video frames support those claims. The idea is novel in combination and execution, not because it discovered a new historical source. That supports 9 rather than 10.

No fix is required to reach 9.

### Presentation — 9/10

> **Official question:** “Does the video clearly demonstrate the project working end-to-end? ... what problem is solved, who it's for, and why it matters? ... creative and memorable?”
>
> **Relevant judge guidance:** show the project working in the first 10–15 seconds; keep one clear path; show Kiro surfaces used with purpose.

The re-recorded MP4 fixes the pass-3 presentation defects. The app is visible immediately. The early app sequence demonstrates selection, reveal, enlarge, examine, LUMINA, the two truth notes, compare, and deep study. The middle insert demonstrates opening `#passage-3`, the Copy link control, the provenance/citation block, Chicago/MLA, and the clipboard-blocked fallback. The final section shows four specs, steering, the rights-hook refusal, source-verifier/MCP evidence, the verification log, the corrected `318 tests passing` count, and the live/repository URLs.

The observed frames in `/tmp/sovereign-video-*.png` and the checked-in `docs/video-contact-sheet.jpg` agree with `docs/video-script.md` “As delivered”. The captions-only, no-audio format is disclosed, there is no apparent unlicensed music, and the runtime is 2:48.73. This is now a 9.

No fix is required to reach 9.

## Pass-3 defect confirmation

| Pass-3 item | Pass-4 result |
|---|---|
| Video omitted deep links/citations and showed `240 tests passing` | **Fixed in the committed MP4.** The 2:49 cut visibly includes the feature and says `318 tests passing`. |
| README said there were three specs | **Fixed.** `README.md:80` says four and names `cite-and-link`. |
| Verification log had stale current wording | **Not fixed.** See defects below. The top still says “Summary (current after Pass 2)”; it still contains a resolved Hortula item under “Not verified”; and it still has a current “Follow-ups for the owner” section asking whether the app should print the Houghton citation even though `data/tablet.json` and `data/rights-allowlist.json` already contain that citation and rights wording. |
| Source-verifier permissions were clean/restricted | **Not fixed in the received checkout.** The current file has the duplicate unrestricted rule, `.bak` exists, `git diff` is non-empty, and the current suite has one failure. Clean `HEAD` still contains the intended restricted configuration. |
| QC/session-log honesty | **Partly fixed.** The committed build evidence is present through the implementation/QC-3 material, but current `qc-judge-4.jsonl` and `.err` are untracked. `README.md` says every Kiro session transcript is committed, which is false for the received checkout if this session is included. |

## Defects and evidence gaps

1. **Current source-verifier configuration is unsafe and dirty.** `.kiro/agents/source-verifier.json` contains both the intended restricted `fs_write` permission and a second unrestricted `fs_write` permission. `git diff` is non-empty, `.kiro/agents/source-verifier.json.bak` is untracked, and `test/source-wording.test.mjs` fails. Fix as specified in the Technological Implementation section.

2. **The verification log is not current despite the build report saying it was updated.** `research/verification-log.md:5` still labels itself “current after Pass 2”. Line 18 places a resolved Hortula correction under “Not verified”. Lines 116–119 retain a current-sounding Houghton citation follow-up even though the implementation already prints the citation in `data/tablet.json:1211` and the allow-list carries it in `data/rights-allowlist.json:19`. Lines 262–268 leave completed or intentionally optional work mixed with active follow-ups. The document does contain historical/superseded labels later, but the top-level current sections are still misleading. Fix by rewriting the current summary and follow-ups to describe the present repository, moving completed items to a dated history section, and retaining only genuinely open verification limits.

3. **The “every Kiro session is committed” claim is too broad for the received checkout.** `README.md:75` makes the claim, while `git status --short` shows untracked `kiro-logs/qc-judge-4.jsonl` and `.err`. These are the current judge session’s logs, not build-session evidence, so this is primarily a packaging/honesty issue. Either commit the intended logs and update `BUILD-REPORT.md`, or qualify the README claim.

4. **The build report overstates the log sync.** `BUILD-REPORT.md:43` says `research/verification-log.md` current sections were updated and that the source-verifier edit was reverted by hand. The file still has the stale current sections, and the same agent edit is present again in the received checkout. Fix the report or make the files match it.

5. **Accessibility and impact validation remain unperformed.** `docs/accessibility-audit.md` says there was no screen-reader, disabled-user, or assistive-technology session. The README says the learner flow was not tried with teachers or students and makes no learning-outcome claim. These are evidence limits, not fabricated claims and not reasons to invent tests. A real external review would strengthen the submission but is not required to pretend that one occurred.

## Required fixes for the only criterion below 9

**Technological Implementation, 8 → 9+:** restore the single restricted source-verifier permission, remove the backup, make `git diff -- .kiro/agents/source-verifier.json` clean, rerun the suite to obtain 318/318 in the received checkout, and reconcile the README/build-report/log claims with the actual committed session logs. The video, README spec count, and presentation now meet the 9 threshold.

