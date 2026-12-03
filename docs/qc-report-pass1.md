> **Historical report.** Scored before the manuscript-room redesign and before the rights rework of Dec 2, 2026 (removal of the Indiana transcription). It describes an earlier version of the app and is kept unchanged below as a record. Do not read it as a score of the current site.

# Independent QC report

**Judgment basis.** I judged the repository at `HEAD` as an independent mock judge. I treated the supplied `https://sovereign-library.onrender.com` URL as the deployment URL, and used `docs/video-script.md` for Presentation because no recording is present. I did not give credit for claims that were only planned, unverified, or left as placeholders.

## Score

| Official criterion | Score / 10 | Weight | Weighted contribution |
|---|---:|---:|---:|
| Potential Impact | 8 | 20% | 1.6 |
| Technological Implementation, including use of Kiro | 9 | 20% | 1.8 |
| Design | 8 | 20% | 1.6 |
| Innovation/Idea | 9 | 20% | 1.8 |
| Presentation | 6 | 20% | 1.2 |
| **Total** | **40 / 50** | **100%** | **8.0 / 10** |

## Verification performed

- `node --test`: **222 tests passed, 0 failed, 0 skipped**, in 2.66 seconds.
- `node scripts/validate.mjs`: **passed**, output `The shelf is clean: allow-list, data and assets all check out.`
- The deployed URL returned HTTP 200. The HTML, both JSON files, both source images, `src/main.mjs`, and both stylesheets returned HTTP 200.
- A local headless-Chrome smoke load rendered all 15 passages and LUMINA. The initial state correctly showed `The projector is dark`. The only browser output was environment-level DBus/GPU noise, not an application error.
- The repository has an MIT `LICENSE`.
- `.kiro/` is at the repository root, 21 Kiro files are tracked, and `.gitignore` does not exclude it.
- The tracked screenshot evidence covers `desktop.png` (1440x900), `reveal.png`, `examine-1541-page.png`, `compare.png`, `deep-study.png`, two truth-note views, and `mobile.png` (390x844).
- No video file is present. The repository contains `docs/video-script.md`, but no `.mp4`, `.webm`, or equivalent recording.

## Criterion judgments

### Potential Impact — 8/10

> **Official question:** “Does the project make a credible case for solving a real problem for a real audience? ... How useful, intuitive, and accessible is it? Would someone actually use this?”

> **Relevant guidance:** “projects that outlive the hackathon: open source, reusable, useful to learners” and “simple and focused beats sprawling, with one clear path.”

**Evidence.** The project has a credible learner-facing purpose: it puts the 1541 Latin, Newton's English, a project-owned rendering, provenance, rights, and labeled interpretations in one offline artifact. `README.md` documents local execution with no dependencies. `LICENSE` makes the code reusable. `research/sources.md`, `data/tablet.json`, and the provenance UI expose source and translation differences instead of presenting a decontextualized quote. `docs/screenshots/truth-note-meditatione.png` and `docs/screenshots/truth-note-as-above.png` show two useful teaching moments. The app also provides a plain-language LUMINA path and a deep-study mode rather than forcing every visitor into the same level of detail.

The case is weaker than a 9 because the real audience and problem are implied rather than demonstrated. There is no user feedback, learner task evidence, lesson example, copy/share citation affordance, or usage data. Accessibility is designed into the markup and CSS, but the spec itself admits that a real keyboard-only walkthrough and screen-reader pass were not done (`.kiro/specs/lumina-guide/tasks.md`, task 15 notes). The README's deployment field is still `LIVE_URL`, which makes the public artifact less discoverable even though the supplied Render URL works.

**Fixes required for 9+.**

1. Replace `LIVE_URL` in `README.md` with `https://sovereign-library.onrender.com`, add the repository URL as a real link, and state the primary audience and learning problem in one concrete sentence.
2. Add one reusable learner affordance, such as a stable passage deep link or copyable citation/source card, and document a short educator or learner use case. Validate it with at least a small recorded task test or user feedback rather than only asserting usefulness.
3. Complete and document keyboard-only and screen-reader testing at desktop and 390px widths. Fix any findings before claiming accessibility as complete.
4. Correct the source-verification and rights disclosures listed under [Defects](#defects-and-honesty-check) so a learner can trust the central teaching claims.

### Technological Implementation, including use of Kiro — 9/10

> **Official question:** “How thoroughly and skillfully does the project use Kiro? Was there a thoughtful strategy to AI development? Was a variety of Kiro tools used impactfully? Does the project show a deep understanding of Kiro features? Was there experimentation?”

> **Relevant guidance:** “show Kiro itself on screen, with breadth of Kiro surfaces used with purpose.”

**Evidence.** This is the strongest part of the submission. There are three spec-mode artifacts with EARS requirements, designs, correctness properties, and tasks under `.kiro/specs/scroll-projector/`, `.kiro/specs/lumina-guide/`, and `.kiro/specs/provenance-rights/`. The steering files separate product truth rules, LUMINA voice, rights, and technical constraints. `.kiro/hooks/rights-guard.json` and `.kiro/hooks/run-tests.json` demonstrate pre-write rights checks and post-write tests. `.kiro/agents/source-verifier.json` and `.kiro/settings/mcp.json` show a custom research agent and fetch MCP integration. The committed `kiro-logs/` include spec, implementation, failed-session, agent, and hook-demo transcripts. `BUILD-REPORT.md` records the aborted Opus session, the DNS failure, model strategy, schema reconciliation, and the sanctioned denied write rather than hiding them.

The implementation is unusually testable for a static visual project. Pure projector state, view models, LUMINA composition, allow-list parity, asset correspondence, security scans, and malformed-data cases are covered. The 222-test result and validator result above are reproducible. The app uses deterministic offline LUMINA data rather than pretending to call a model. The code evidence for `src/lumina/lumina.mjs`, `src/projector/projector-state.mjs`, `scripts/validate.mjs`, and `scripts/hooks/guard-write.mjs` matches that strategy.

This earns 9 despite the documentation defects below because Kiro use is broad, purposeful, and backed by working artifacts. I did not award 10 because the custom-agent permissions are internally confusing and the source-verification record was not brought up to date after the later manual image check.

### Design — 8/10

> **Official question:** “Does the project deliver a complete, coherent product experience, not just a technical proof of concept? Is the design intuitive, polished, and intentional?”

> **Relevant guidance:** “simple and focused beats sprawling, with one clear path” and “a friendly ghost-guide UX with funny errors, scare then make it easy.”

**Evidence.** The visual language is coherent and intentional: parchment, night library, emerald light, gold controls, and a projector metaphor are carried through the scroll and panels. `docs/screenshots/desktop.png` shows a polished initial state with the scroll, projector, and LUMINA visible. `reveal.png` demonstrates the projected three-layer reading. `examine-1541-page.png` shows the page image, highlighted approximate region, source, locator, and rights details. `compare.png` and `deep-study.png` show distinct study modes. The narrow screenshot demonstrates a 390px LUMINA layout. The implementation uses native controls, focus styling, reduced-motion rules, same-origin assets, and text-content DOM construction (`test/projector-page.test.mjs`, `test/security-scan.test.mjs`, `test/projector-colors.test.mjs`). The ghost strings and LUMINA opening lines follow `.kiro/steering/lumina-voice.md` and are tested in `test/lumina-engine.test.mjs`.

The experience is not yet a 9 because the first screen presents several equally prominent routes: passage rows, projector controls, LUMINA truth-note picks, and a `Begin with passage 1` button. The script has a clearer select → reveal → examine path than the initial UI itself. The desktop evidence also shows a dense three-column scroll and long right-hand panels that require page scrolling before all controls and content are visible. The spec task explicitly says that a real keyboard-only and screen-reader pass was not done. Structural accessibility tests are valuable, but they do not prove the complete experience for assistive-technology users.

**Fixes required for 9+.**

1. Make `Begin with passage 1` the unmistakable first-run primary action, and visually demote secondary truth-note and study routes until after the first selection. Keep the rich options, but establish one obvious path matching the video.
2. Run a real keyboard-only and screen-reader audit. In particular, test focus after every view transition, the compare form, the source-image link, the credits dialog, and the long LUMINA update. Avoid announcing an entire long answer as one atomic live-region update if that is what the audit reveals; announce the changed heading/status instead.
3. Test and capture 375px and 390px flows for select, reveal, enlarge, examine, compare, deep study, credits, and recovery from a missing asset. Fix any clipping, excessive scrolling, or focus loss, then include the results in the repo.
4. Add one concise in-app orientation line or progress cue that tells a first-time visitor what to do next without requiring the README or video.

### Innovation/Idea — 9/10

> **Official question:** “How creative and novel is the concept ... Are any unusual technologies or public resources (like datasets) leveraged or combined in a unique way?”

> **Relevant guidance:** “something wickedly creative that actually works.”

**Evidence.** The Resurrection category is used directly rather than cosmetically. An early information artifact becomes an interactive parchment scroll, with a projector that reveals, enlarges, examines, and compares witnesses. The unusual combination is the point: a public-domain 1541 page image, Newton's manuscript transcription, a generated source-grounded data file, approximate source-region highlighting, and a deterministic ghost guide that separates `Documented`, `Translation note`, and `Interpretation`. The two truth notes turn textual variants into memorable interaction rather than decoration. `docs/screenshots/truth-note-meditatione.png` makes the `meditatione`/`mediation` distinction visible, and `docs/screenshots/truth-note-as-above.png` corrects a familiar paraphrase. The idea is creative and, importantly, the tests show that the core interactions actually work.

The concept is a strong 9. It is not a 10 because the underlying scholarly materials are known resources and the holographic layer is a presentation metaphor; the novelty comes from their combination and execution, not from a new research discovery. That is appropriate for Resurrection and does not require a fix to reach 9.

### Presentation — 6/10

> **Official question:** “Does the video clearly demonstrate the project working end-to-end? ... what problem is solved, who it's for, and why it matters? ... creative and memorable?”

> **Relevant guidance:** “show the project working in the first 10-15 seconds.” The forwarded guidance also emphasizes a focused path and showing purposeful Kiro surfaces.

**Evidence for the planned presentation.** `docs/video-script.md` is a disciplined 2:40 plan under the hard three-minute limit. It puts the app on screen by 0:05, uses a clear select → reveal → enlarge → examine path, includes LUMINA and both truth-note beats, shows deep study, then shows specs, steering, hooks, the custom agent, MCP, and verification evidence. The captions are specific and the planned visuals are supported by `docs/screenshots/desktop.png`, `reveal.png`, `examine-1541-page.png`, `deep-study.png`, and the truth-note screenshots. The proposed “Kiro surprised me” beat is memorable and communicates why the source comparison matters.

The actual submission is incomplete: there is no video to demonstrate end-to-end operation, no recorded narration, and no final end card. `README.md` says `Video: (coming)`. A script cannot prove that the app works on the live URL, that the recording stays under three minutes, or that the claims are presented clearly. This is a submission requirement failure, so the score cannot be 9 even though the script itself is good.

**Fixes required for 9+.**

1. Record and submit the actual video, under three minutes, with the app visible by 0:05 and the full select → reveal → examine → LUMINA → truth note → deep-study path working on the supplied live URL.
2. Include on-screen captions, disclose an AI voice if used, use only owned/licensed music or no music, and show the actual `https://sovereign-library.onrender.com` URL, repository URL, MIT license, and `222 tests passed` result in the end card.
3. Show Kiro evidence legibly during the 1:45 segment: one EARS requirement, one steering file, the hook denial, the custom-agent configuration, and the verification log. Keep the cuts short enough that the surfaces are readable rather than merely flashed.
4. Replace or source the unsupported historical wording identified below before recording. The script must not claim more verification than the log supports.

## Defects and honesty check

These are defects, not optional polish:

1. **The README does not publish the working URL.** `README.md:9` says `Live app: LIVE_URL`, while the required deployment at `https://sovereign-library.onrender.com` is live. This is a discoverability and submission-documentation failure.
2. **The required video is absent.** `README.md:9` says `Video: (coming)`, and the repository contains only `docs/video-script.md`. A script is not the required video.
3. **The README's “no network calls at runtime” claim is literally false.** `src/provenance/mount.mjs` calls `fetch()` for the same-origin JSON files and the UI loads same-origin images. The accurate claim is “no external network calls and no model/API calls; only same-origin static data and assets are loaded.” LUMINA itself is offline and deterministic, which is supported by `src/lumina/lumina.mjs` and the tests.
4. **The two headline truth claims are presented as fully verified while the verification log says otherwise.** `README.md` calls the truth notes “verified against the sources.” `research/verification-log.md` explicitly says the verifier did not read the 1541 image and that the 1541 side of the differences and the “as above” claim is unchecked or half-verified. `.kiro/specs/lumina-guide/tasks.md` later records that an implementation pass read the image, but also says “The verification log itself has not been updated.” Either update the log with the image evidence and precise limits, or soften the README/app claim.
5. **The Khunrath rights wording overstates the verification.** `data/rights-allowlist.json` and `data/tablet.json` label it simply `Public domain`. `research/verification-log.md` says the Commons page instead states that Houghton Library believes it to be public domain in the United States, and requests the exact citation `Typ 620.09.482, Houghton Library, Harvard University`. The image credit includes `Typ 620.09.482` but omits `Harvard University`, and the rights status remains stronger than the verified wording. Correct the allow-list, image caption, and UI rights text consistently.
6. **The source-verifier agent configuration is internally inconsistent.** `.kiro/agents/source-verifier.json` lists `write` under `tools` but omits it from `allowedTools`, while the build report says the agent wrote `research/verification-log.md`. Reconcile the declared tools and permissions so another judge can understand whether the agent is read-only, or is allowed to write exactly that one file.
7. **Accessibility completion is asserted more strongly than it was tested.** The product and README present accessibility as a completed requirement, but `.kiro/specs/lumina-guide/tasks.md` explicitly says a real keyboard-only walkthrough and screen-reader pass were not done. The structural tests are good evidence of intent and some properties, not a substitute for those user-path checks.
8. **The historical framing contains unsupported absolutes.** `README.md` says “The scroll was humanity's first portable information technology,” and the video script says the Tablet was copied by “alchemists ... for centuries.” Those claims are not established in `research/sources.md`, which is declared the only permitted source of facts for the app. Either cite and add the evidence to the research record, or change the wording to a defensible description such as “a very early portable information technology” and “a text Newton copied and studied.”
9. **The Kiro transcript claim needs a repository check before submission.** `BUILD-REPORT.md` says every session transcript is committed and lists a `qc-judge` session, but in this checkout `kiro-logs/qc-judge-1.jsonl` is untracked. The original build sessions are well represented in tracked `kiro-logs/`; either commit the claimed judge transcript or say that the QC run is local and excluded. Do not claim every session is committed if that is not true in the submitted Git tree.

## Requirements disposition

| Requirement | Result |
|---|---|
| Root `.kiro/` present and not gitignored | **Pass** |
| OSI license | **Pass**, MIT license present |
| Working app URL | **Pass**, supplied Render URL returned HTTP 200 and its static files loaded |
| Video under three minutes | **Fail**, no recording present |
| Automated tests | **Pass**, 222/222 |
| Rights/data validator | **Pass**, clean output, with the Khunrath rights-description defect above |
| Honest source and verification presentation | **Needs correction**, defects 4, 5, and 8 |
| Presentation readiness | **Fail until recorded**, despite a strong script |
