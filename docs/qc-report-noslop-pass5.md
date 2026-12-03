# No-Slop independent review, pass 5

**Entry:** The Sovereign Library: First Working Shelf (Kiroween 2026, Resurrection)
**Reviewed:** Dec 2, 2026, about 8:30–8:55 PM CT. Repo HEAD `866a381`. Live app https://sovereign-library.onrender.com (all files byte-compared to HEAD; the one JPEG that differs is Cloudflare Polish recompression, not a deploy gap).
**Standard applied:** *No-Slop Factory Standard – Loving Grace & Mo'ja (Nov 22 2026)*, Drive doc `1p9tuKkeFTyTtxWt3LLB59UpKgrSqD-KSNdCfHEninWo`, sections 2 and 3, read in full this run.
**Role:** read-only reviewer. I changed no app code, deployed nothing, and touched only this file. Tests ran in a temp copy.

## Verdict

**Not ready to call "done." Score 6.8 / 10 (pass 4 said 8.8; that pass pre-dates four rounds of unreviewed redesign and missed the rights issue below).** The research is honest and the Kiro evidence is real. The weak points are fixable before Dec 4: one rights claim that is false, several Devpost/README claims that are no longer true, builder instructions leaking into the UI, a papyrus that is paler and flatter than the mockup, and a video that shows the old look.

What I verified myself:
- `node --test`: **376 pass, 0 fail**. `node scripts/validate.mjs`: "The shelf is clean". Both run on a copy of HEAD.
- The app loads, with no console errors and no 4xx on the page's own assets. A scripted run (select passage 3, Reveal, Examine, Compare, Ask LUMINA) gave no exceptions. The URL hash became `#passage-3`.
- No horizontal overflow at 320, 375, 768, 1440 and 1920 px.
- I opened the 1541 page image: "meditatiōe unius" is printed, and "Verū sine mendacio", "Pater omnis telesmi" and "Hortula=" are all there. The *meditatione*/"mediation" truth note and the "as above, so below is not in the text" note are **true** against the page image.
- The Kiro hook denial is real: `kiro-logs/impl-4-guard-gap-and-hook-demo.jsonl` shows `fs_write` "intercepted by PreToolUse hooks", with the ghost error text.
- GitHub (public API): repo is public, MIT shows, description set, topics set.
- No secrets, tokens, phone numbers or street addresses in the tracked tree or logs (regex scan). Commit email is a GitHub noreply address.

I could not verify: Newton's English against the Indiana transcription (their server returns 500 and WebFetch is blocked; I rely on the committed verifier log), a real screen reader, a physical phone, Safari or Firefox, or the CRM.

## Scores (five equal criteria)

| Criterion | Score | One-line reason |
|---|---:|---|
| Impact | **8** | A real audience (curious readers, students). Facts are sourced and the notes are honest. Docked for the unlicensed transcription claim and because the guide's readings are boilerplate. |
| Technological (real Kiro use) | **7** | Specs, steering, hooks, two custom agents, MCP and 22 logged sessions, with a real hook denial. Docked because the last four UI rounds were hand work yet BUILD-REPORT still says "Everything else is Kiro's." The reviewer agent has a shell. The restyle spec is obsolete. |
| Design | **6** | Layout follows the mockup, but the papyrus is a pale, flat, wash-covered sheet. The "hologram" is a small card in a cramped scroll box. Two of three menu tabs are dead. About 140 lines of dead projector CSS. |
| Innovation | **8** | Fact/legend/interpretation labels plus the examine-on-the-1541-page view is a real idea, and the truth notes are the best beat. LUMINA is a template engine, which the UI admits, so no AI novelty. |
| Presentation | **5** | The video shows the old green look, has no audio and doesn't show Kiro until 1:40. The Devpost draft has at least six stale or false claims. README describes a page that no longer exists. |
| **Mean** | **6.8** | Fixable to about 8 with the must-fix list below. |

## Pass/fail against the No-Slop rules

| # | Rule (standard §2/§3) | Result | Evidence |
|---|---|---|---|
| 1 | One job per agent | **Pass** | `source-verifier` (research) and `judge-qc` (review) are separate from the builder. This review is separate again. |
| 2 | Written rule sheet first (FACTORY.md / AGENTS.md at repo top: platforms, test commands, no-go, report location) | **Fail** | Neither file exists in the repo. `.kiro/steering/` is a Kiro rule sheet but names no no-go list or report location. |
| 3 | Checkers/reviewers are read-only, tools restricted | **Fail (partial)** | `.kiro/agents/judge-qc.json` lists `shell` and `write` (write path-limited). The headless runs use `--trust-all-tools` per the build notes. BUILD-REPORT records the Kiro CLI re-dirtying `source-verifier.json` while the judge ran. `.kiro/settings/mcp.json` has `--allow-private-ips` plus `autoApprove: ["fetch"]`. |
| 4 | Nothing ships without a passing review and Bridgett's Go | **Fail (process)**; **Pass (submission)** | Live deploys of the warm palette, manuscript room and mockup-faithful rounds (commits e28a3a4, 7f1b9ad, 4f62e40) went out with no reviewer pass; the last QC was pass 4, before them. Devpost is correctly **not submitted** and the draft says so. |
| 5 | Short evidence report with a freshness note | **Fail** | `BUILD-REPORT.md` is a 14 KB running log, not a short report, and has no freshness note. It never flags its own stale lines (see "Everything else is Kiro's"). |
| 6 | No invented facts | **Fail** | The source texts are accurate. Several public claims are not: items 1–5 and 9–11 in the must-fix list. |
| 7 | Smallest change | **Partial** | Four restyle rounds were driven by the owner's feedback. The last two changed about 1,000 lines of CSS and left the old approach in place (rule 8). |
| 8 | Delete dead code and stale files | **Fail** | `.projector-device`, `.beam`, `.lens` are forced `display:none` (`styles/library.css:1250`), yet ~140 lines of CSS, DOM nodes, two art files (`brass-projector.webp`, `lantern-beam.webp`) and tests stay "for tests." 36 screenshots, many of old looks. `docs/accessibility-audit.md` and `docs/papyrus-room-verification.md` describe a DOM that is gone. |
| 9 | Retrospective and procedure update | **Partial** | "Notable Kiro behaviour" notes exist. There is no retro on why four design rounds were needed and no procedure change (no AGENTS.md). |
| 10 | Full observability, nothing hidden | **Pass** | Every Kiro transcript is committed, failures included. Unlogged trivial runs are disclosed. |
| 11 | No self-started scheduled runs | **Pass** | None in this repo. |
| 12 | Deliverables in personal Drive, logged in CRM; no passwords, addresses, tax IDs or phone numbers in files | **Partial** | The privacy scan is clean. **Drive copies are stale**: the folder holds the old green `screenshot-desktop.png`, a QC set that stops at pass 4, an older MP4 (11,155,085 bytes vs 11,416,524 in the repo) and a BUILD-REPORT doc from 6:59 PM CT. CRM not checked. |

## Must-fix before Fri Dec 4, 2:00 PM PT (4:00 PM CT)

**Rights and honesty (highest risk)**

1. **The "public domain" claim for the Newton transcription is wrong.** The app shows Newton's English and Latin from *The Chymistry of Isaac Newton* (Indiana University). That site's copyright page says the texts are "for non-commercial, personal, or research use only," that redistribution needs "prior written permission" of William R. Newman, and that copyright to the edition is his. Newton's own words are public domain, but the edited normalized transcription is not offered that way. No QC pass or the source-verifier read the terms. The claims are now false in these places: `index.html` footer ("Every text and image here is public domain or written for this project"), `README.md` "Every text source is public domain" and `.kiro/steering/rights-allowlist.md:9`, `data/rights-allowlist.json`, `research/sources.md`, the Devpost draft, the GitHub topic `public-domain`, and the MIT claim over a repo that contains the text. Owner decision needed: (a) ask the project for permission (the owner must send it), or (b) re-key Newton's text from the manuscript images yourself, or (c) reword honestly everywhere ("Newton's words are public domain; the transcription is © Indiana University, shown with attribution under their terms; we have not asked for permission") and take the risk knowingly. Do not leave it as is.
2. **The footer is also false for the art.** The concept art is ChatGPT-generated and owner-created. README says "not public domain." Change the footer sentence and `index.html` footer in the same edit as item 1.
3. **"Works offline-first" (Devpost line 22) is false.** There is no service worker or manifest; the page needs the network. Delete the claim.
4. **"An AI guide that refuses to blur fact and legend" (Devpost "Accomplishments") contradicts the UI** ("a mock guide, no network, no AI service"). Say "a rule-based guide" or "a guide built from the shelf's own data."
5. **"A parchment scroll unrolls" (Devpost; `README.md:16`) is false.** No unroll animation exists in the CSS now (no `unroll` match in `styles/` or `src/`), and the sheet is papyrus. README also says "night-time library" and "limestone reading room at night"; the live room is sunlit.
6. **The builder's instructions leak into the user interface.** Live strings include "(Whether Newton read a source with 'mediatione' is NOT documented here; do not claim it.)" (passage 3 note, also in LUMINA/Examine), "(a modern reading; label as modern)" on all 15 passages, and "This build does not use the following text." (page-image caption). Rewrite in reader-facing language in `research/sources.md` and rebuild `data/tablet.json` with `scripts/build-data.mjs`. Raw IDs ("Source: petreius-1541") are also shown to readers.
7. **Boilerplate presented as passage analysis.** The same Alchemical, Cosmological and Psychological readings are stamped on passages 1–15, `data/tablet.json` has `interp-alch`, `interp-cosmo` and `interp-psych` identically on all 15 passages (counted). The alchemical one says "this is how Newton's own Commentarium treats it" under passage 1 ("It is true…") and passage 12. That is attached to the wrong claim and reads as filler. Keep it on the passages where it applies (the "one thing" passages) or cut it to a single shelf-level note. LUMINA's "Explore" shows the same list every time.
8. **BUILD-REPORT contradicts the commits.** "Everything else is Kiro's… `styles/`, `index.html`…" is false: `git blame` shows 479 of 1,382 lines in the current `styles/library.css` and 57 of 152 in `index.html` were last written by the hand-round commits, and the rewritten layout, `src/shared/material-menu.mjs` and the test changes are hand work too. The report's own hand-work paragraphs say so. Fix the sentence and state plainly that the final look (palette, manuscript room, mockup-faithful layout, `material-menu.mjs`, test rewrites) was hand work by the research assistant, not Kiro. Judges read this; a false Kiro claim costs more than a smaller one. Also note the hand rounds edited the tests to match the new look.
9. **Devpost numbers are stale.** "318 automated tests" (real: 376; the video card says 373). "Four specs"/"four steering files" (README table, Devpost; there are five specs and `.kiro/specs/papyrus-room-restyle` exists). "About 289 Kiro credits" (BUILD-REPORT totals 380.0 through session 22). Video length "2:49" in Devpost vs 2:47.7 measured by `ffprobe` vs "2:48" in README.
10. **Promo drafts read as AI copy and speak for the owner.** Examples: "I just finished a build I'm really proud of," "A scroll you can switch on ✨📜," "Fun find while building it," and "I used Kiro… I wrote down honestly" (the research assistant wrote the log, not her). Rewrite in her actual voice or cut to two plain sentences. The Devpost "not a chatbot, not a PDF, but the object" line and "Honest by construction" also read generated.
11. **Accessibility overclaim:** "keyboard and screen-reader accessible." `docs/accessibility-audit.md` itself says no screen-reader session was done, and the audit describes the old layout (32 focusable; BUILD-REPORT says 18 now). Say "keyboard-operable; screen-reader test not yet done."

**Design and function**

12. **Papyrus does not match the mockup closely enough to call it done.** Layout is right (left menu, centre sheet, pale Source notes, projector lower left, ledge buttons). The sheet is not: the mockup's is deep honey-brown with dense dark ink and a ragged dark rim. The live sheet is a pale tan with a white wash over it, so it reads like linen with a torn edge. Side-by-side in `docs/screenshots/mockup-vs-live.png`. Darken and de-wash the sheet (keep the text-contrast tests green). The ink on the sheet in the mockup is the character of the image; "ghost strokes" at near-zero opacity lose it.
13. **The holographic projector is no longer where the action is.** The beam and lens elements are `display:none`. The room's baked-in lamp gets a faint CSS glow, and the "hologram" is a card in the right column. On mobile there is no projector at all. The brief and the Devpost headline are "a functional holographic projector." Either project the selected passage visibly from the lens toward the sheet (even a lit band over the selected row), or retitle honestly.
14. **The right column is a small scroll box.** Source notes + projector + LUMINA share about 640 px of height on a 1440×900 screen; Examine (with the 1541 page thumbnail) and Compare are squeezed to ~300 px of inner scroll (`docs/screenshots/mockup-room-desktop-passage.png` shows it; I reproduced it live at 1440×900). The intro text under "Source notes" is cut off with an ellipsis ("and …") and is mislabelled: it is not source notes. Give the examine view room (modal or expand), and put the real source note in that card once a passage is selected.
15. **Dead menu tabs.** "Parchment" and "Scroll" only print "coming to the shelf." This breaks Sergio's "one simple path." Remove them, or make them do something true.
16. **Duplicate controls.** A selected passage shows inline Reveal / Examine / Ask LUMINA *and* the ledge shows the same three. The mockup's "Zoom" is hidden inside "More" as A−/A+. Pick one set.
17. **Khunrath block is a black slab** under the warm UI, with a long legal-style caption that repeats the credit three times (`credits-model` text). Restyle it warm and shorten the caption.
18. **LUMINA opening line "The lamp flickers green. The tablet is awake."** (`src/lumina/lumina.mjs` OPENING_LINES) — green again, and `.kiro/steering/lumina-voice.md` still says "a small emerald light that lives in the projector." Update both. Also `.kiro/specs/papyrus-room-restyle/requirements.md` asks for an "emerald glow" and a brass lantern in the panel, so the spec no longer describes the build (spec drift; write a short "superseded" note or a new spec).

**Video (known, flagged only)**

19. `docs/demo/sovereign-library-demo.mp4` (2:47.7, 1920×1080, no audio) shows the old dark green look. Beyond re-recording: app is visible at 0:00 (good), but Kiro evidence only starts around 1:40, and a captions-only cut is thin for Presentation. `docs/demo/tools/record.mjs` hard-codes green highlight rings and caption borders (`#7ff0c0`, `rgba(120,230,180,…)`); change them before re-recording or the new video will carry green overlays. Aim for Kiro on screen by 0:45 and a voice track (her own, or a disclosed voice).

**Process**

20. Add a 15-line `AGENTS.md` (supported browsers, `node --test` and `node scripts/validate.mjs`, no-go list, where reports go). Make `judge-qc` read-only: drop `shell`, keep one path-limited report write.
21. Delete the dead projector CSS/DOM/art and the tests that protect them, or restore them to use. Delete stale docs (`papyrus-room-verification.md`, the old parts of `accessibility-audit.md`) and the unused screenshots; keep five or six current ones.
22. Re-upload fresh copies to the Drive folder `1j6jSlu6y_BWuvksR7tVsnCh1oHbI9pxC` (current README, BUILD-REPORT, Devpost draft, screenshots, final video); several there are older than the live site. Log in the CRM.
23. **Do not change** the LICENSE holder name without the owner. It says "Bridgett Sanders" while the owner's legal name may differ; that is a legal-identity question for her before Devpost, not for an agent.

## Nice to have

- GitHub About: add the live URL as Homepage (currently empty). Remove topic `public-domain` until item 1 is settled.
- Repo weight: `.git` is 127 MB and `kiro-logs/` is 104 MB. That is honest evidence, but a visitor cloning it will notice. Add a one-line README note, or `git lfs`, or gzip the oldest logs.
- Add a GitHub Action that runs `node --test` (Sameer: OSS that outlives the hackathon). Add a short CONTRIBUTING.
- Touch targets: `‹ › A− A+` are 42×44 px, just under the 44 px the project's own audit cites; the source link is 22 px tall. Fine for WCAG 2.2 AA (24 px), but the audit claim "44 px or more" is off.
- Two `<h2>` in the intro card ("Source notes" and "The Emerald Tablet") is a heading-structure smell.
- "Documented" is also the label on the project's own modern rendering in LUMINA's Fact-vs-speculation list. Use "Our rendering."
- "300-year-old manuscript translation" (Devpost) is closer to 340; "late 17th c." is safer.
- `docs/qc-report-pass1..4.md` score the pre-redesign app. Add a one-line header "scored before the manuscript-room redesign" so nobody quotes 8.8 for the current build.

## Judge fit

- **Sergio (simple, one path):** the first screen has one primary action, "Begin with passage 1." Dead tabs, duplicate buttons and the More menu dilute it (items 15–16).
- **Floor (scare, then make it easy; ghost guide; funny errors):** four ghost errors exist and are good; the opening lines work. LUMINA is an orb plus text, not a visible ghost. The Examine view and the black Khunrath slab are the scary part of the page, in the wrong way.
- **Dustin (breadth of Kiro):** specs, steering, hooks, custom agents, MCP, multi-model; breadth is strong. Overstated by item 8 and a few "Kiro wrote it" lines.
- **Geethanjali (specs, steering, hooks, "Kiro surprised me"):** strongest area. The verifier's finding is real, verified against the page image, and the hook denial is in the logs. Keep this at the front of the video.
- **Sameer (OSS that outlives):** MIT, tests, no dependencies, citation and deep-link features; weakened by the Newton transcription terms, no CI, no AGENTS.md or CONTRIBUTING.

## Freshness note (standard §2)

- **Current:** `data/tablet.json` and `research/sources.md` (Dec 2, 7:08 PM CT); app code; 376 tests; the live deploy equals HEAD.
- **Stale, fix or remove:** the Devpost draft numbers and claims (items 3–5, 9, 11), README lines 6, 16 and 28, `BUILD-REPORT.md` "Everything else is Kiro's," `docs/papyrus-room-verification.md`, `docs/accessibility-audit.md`, `docs/video-script.md` "As delivered," QC pass 1–4 scores, `.kiro/steering/lumina-voice.md` (emerald), the Drive folder copies.
- **Should be removed:** dead `.projector-device` / `.beam` / `.lens` CSS, DOM and the two art files (item 21); old-look screenshots.
- **Removed this run:** nothing. Reviewers do not delete.

## Retrospective (what to change in the line)

1. Run a rights check on every *transcription*, not only on the underlying text. Five QC passes read the Commons pages and never the Indiana terms.
2. Put "reviewer pass before deploy" in an AGENTS.md. Four visual rounds went live unreviewed because each was a quick fix.
3. Make the reviewer prompt (`docs/qc-prompt.md`) grep the UI text for builder instructions ("do not", "label as", "this build") and check every README/Devpost number against the repo.
