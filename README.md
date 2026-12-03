# The Sovereign Library: First Working Shelf

**Kiroween 2026 · Category: Resurrection · by Bridgett Sanders / Loving Grace Technologies**

Long before screens, the scroll was how knowledge travelled. This project brings one back to life:
the **Emerald Tablet** (*Tabula Smaragdina*) as a living parchment scroll in a night-time library, with a working
**holographic projector** and **LUMINA**, a ghost guide who always tells you which part is fact and which part is legend.

**Live app:** https://sovereign-library.onrender.com  ·  **Repo:** https://github.com/Bridgett50/sovereign-library  ·  **Demo video:** [docs/demo/sovereign-library-demo.mp4](docs/demo/sovereign-library-demo.mp4) (2:48, captioned, no audio; YouTube link added at submission)  ·  **License:** MIT

**Who it's for:** curious everyday readers who have met the Emerald Tablet only as a quote ("as above, so below") and want to see what the old texts actually say, plus students and researchers who need the witnesses side by side with sources. **The problem:** ancient texts circulate online as unsourced fragments, with legend and fact blurred together.

![The Sovereign Library on desktop](docs/screenshots/desktop.png)

## What you can do
1. **Read the scroll.** It unrolls on load with 15 passages in three aligned layers:
   - **Latin, as printed in 1541** (*De Alchemia*, Nuremberg: Johannes Petreius, p. 363). The real page image is in the app.
   - **Isaac Newton's English** (Keynes MS 28, King's College Cambridge, via *The Chymistry of Isaac Newton*).
   - **Modern rendering**, written for this project and labelled as ours.
2. **Use the projector.** Select a passage → **Reveal** it as a hologram → **Enlarge** (A−/A+) → **Examine** (provenance,
   rights, and the passage on the 1541 page) → **Compare** two layers or two passages side by side.
3. **Ask LUMINA.** Explain · Explore meanings · Compare · Fact vs Speculation. Every statement carries a visible label:
   **Documented**, **Translation note** or **Interpretation**.
4. **Truth notes** (our favourite demo moment; see [research/verification-log.md](research/verification-log.md) for exactly what was checked and how):
   - Both Latin witnesses read ***meditatione*** (meditation). Newton's English says "**mediation**".
   - **"As above, so below" does not occur** in either witness. The text says what is below is *like* what is above.
5. **Deep study** (one toggle): Newton's own Latin copy beside the 1541 print, verified variants, full citations.
6. **Look around the Papyrus Reading Room.** The page is a limestone reading room at night, the scroll is papyrus, and a brass
   lantern in the corner of the projector throws a beam that brightens as you select and reveal a passage. It is decoration only
   (see [docs/papyrus-room-verification.md](docs/papyrus-room-verification.md)).

## Cite and link
- **Deep links.** `#passage-N` (N from 1 to 15, no leading zero) opens that passage, revealed. Selecting a passage updates
  the address and adds one history entry; Back and Forward re-select the passage. An invalid hash such as `#passage-99`
  is ignored and LUMINA's "Even ghosts get lost in the stacks" line appears. Going Back to an address with no hash leaves
  the current selection as it is.
- **Copy link** (projector toolbar, enabled once a passage is selected) copies the full address, for example
  `https://sovereign-library.onrender.com/#passage-3`.
- **Citations.** *Examine* a passage, open **Full provenance and rights**, and find **Cite this passage**. It gives a
  Chicago-style or MLA-style citation (simplified, not a full style-guide check) for all four layers: the 1541 Latin, Newton's
  English, Newton's Latin copy and the modern rendering. **Copy citation** copies all four entries. Chicago is the
  default on every load and the choice is not stored.
- **Fill in the date yourself.** Each entry for a printed or manuscript source ends with the literal `accessed [date]`.
  The app never writes a date for you. If the clipboard is blocked, the link or citation appears in a text box,
  already selected, so you can copy it by hand.

## For teachers and learners
A **suggested** lesson flow, about 15 minutes. It was written from how the app works. It has **not** been tried with
students or teachers, and we make no claim about learning outcomes.

1. **Find passage 3.** Open the app, type `3` in the Passage box and press **Go** (or select it on the scroll), then press **Reveal**.
2. **Read the layers.** Read the 1541 Latin, Newton's English and the modern rendering aloud. Ask what is the same and
   what looks different.
3. **Compare *meditatione* and *mediation*.** Press **Compare**, keep "Two layers of the selected passage" with
   *Latin, as printed in 1541* and *Newton's English*, then **Project the comparison**. The Latin has *meditatione*
   ("by meditation"); Newton's English has "mediation". The *Translation note* in the sources says exactly that and
   adds that whether Newton read a source with *mediatione* is not documented, so learners should not claim it.
4. **Cite it.** Press **Examine**, open **Full provenance and rights**, choose **Chicago**, then **Copy citation**. Paste it
   into a document and replace `accessed [date]` with the day you looked. Switch to **MLA** and compare the two layouts.
5. **Share the link.** Press **Copy link** and send the address ending `#passage-3`. Whoever opens it lands on passage 3.
6. **Keep fact and opinion apart.** Ask LUMINA what passage 3 might mean. Her answers are labelled **Documented**,
   **Translation note** or **Interpretation**. Ask learners to say which kind of statement each one is.

Every citation is built only from the shelf's own sources (see [research/sources.md](research/sources.md)). Check it
against your teacher's or publisher's style guide before you hand it in.

## Run it locally
No build, no dependencies, no keys.
```bash
git clone https://github.com/Bridgett50/sovereign-library && cd sovereign-library
python3 -m http.server 8000        # then open http://localhost:8000
node --test                        # run the test suite (Node 20+)
node scripts/validate.mjs          # rights + data validator ("The shelf is clean" or a ghost error)
node scripts/build-data.mjs        # rebuild data/tablet.json from research/sources.md
```

## How Kiro built this
Kiro CLI 3.8.1 (V3 engine), headless. Every Kiro session's raw transcript (stream-json) is committed in [`kiro-logs/`](kiro-logs/), including failed and aborted runs.
See [BUILD-REPORT.md](BUILD-REPORT.md) for exactly what Kiro wrote and what a human changed.

| Kiro feature | Where | How it was used |
|---|---|---|
| **Spec-driven development** (spec mode) | [`.kiro/specs/`](.kiro/specs/) | Four specs: `scroll-projector`, `lumina-guide`, `provenance-rights` and `cite-and-link` (deep links and citations, written tests-first), each with EARS requirements, a design with correctness properties, and tasks. Generated with `kiro-cli chat --mode spec`. |
| **Task execution** | `tasks.md` checkboxes | Kiro implemented every task in a separate default-mode session per spec, and ticked each one off. One spec (`provenance-rights`) was declared canonical, and Kiro reconciled the other two designs to it. |
| **Steering** | [`.kiro/steering/`](.kiro/steering/) | `product.md` (vision, priorities, truth rules), `lumina-voice.md` (ghost voice and funny errors), `rights-allowlist.md` (public-domain allow-list), `tech.md` (zero-dependency stack, a11y, CSP). Written by a human, loaded by Kiro in every session. |
| **Agent hooks** | [`.kiro/hooks/`](.kiro/hooks/) | `rights-guard`: on PreToolUse for every write, runs the validator and **denies** any source not on the allow-list, with LUMINA's error "I'm a ghost, not a pirate. That source isn't on the allow-list." `run-tests-after-write` / `run-tests-on-save`: run `node --test` after each write or save. Hook firings are visible in the session logs (`hook_update` events). |
| **Custom agents** | [`.kiro/agents/`](.kiro/agents/) | `source-verifier`: a research agent that may read anything and use the fetch MCP without prompting (`allowedTools`), and whose `write` tool is restricted to the single file `research/verification-log.md` (`toolsSettings.write.allowedPaths`). `judge-qc`: an independent mock judge on a different model family (gpt-5.6-luna) that may only write `docs/qc-report.md`. |
| **MCP** | [`.kiro/settings/mcp.json`](.kiro/settings/mcp.json) | A fetch MCP server, used by the source-verifier to check every Newton passage against the online transcription and to read the Commons rights statements → [`research/verification-log.md`](research/verification-log.md). Its first attempt failed on a sandbox DNS setting; that log is kept in `kiro-logs/`. |
| **Model strategy** | logs | Claude Sonnet for specs, LUMINA and verification; Claude Opus for the visual scroll and projector; Claude Haiku for scratch experiments. |

## Sources and rights
Only allow-listed sources are used, and the validator and hook enforce it. Every text source is public domain; the decorative owner-made concept art is also allow-listed and credited, and it can never back text.
| Source | Rights | Credit |
|---|---|---|
| *Tabula Smaragdina*, *De Alchemia* (Nuremberg: Petreius, 1541), p. 363 | Public domain | Wikimedia Commons, marked Public domain, source e-rara (the Commons page does not name the holding library) |
| Isaac Newton, Keynes MS 28 (English f. 2r–v; Latin f. 6r) | Public domain text | Transcription: *The Chymistry of Isaac Newton*, ed. W. R. Newman, Indiana University (2010), http://purl.dlib.indiana.edu/iudl/newton/ALCH00017 |
| Heinrich Khunrath, *Amphitheatrum sapientiae aeternae* (1609), engraving | Public domain in the United States (per Houghton Library, via Wikimedia Commons) | Typ 620.09.482, Houghton Library, Harvard University |
| Modern rendering, plain-sense lines, interpretations, code | Ours (MIT) | This project |
| Concept art in `assets/art/` (sunlit limestone room, brass projector, beam haze, papyrus fragment cut-out with real torn edges and only faint ghost strokes, an illustrative facsimile), generated with ChatGPT | Owner-created, decorative only; not public domain, not evidence, not a manuscript | Concept art generated with ChatGPT for Loving Grace Technologies. |

Interpretations are offered as possibilities, never as history. Nothing here claims the Tablet's age or authorship
beyond what the cited sources state.

## Security checklist
- [x] No secrets, keys or tokens in the repo (scanned; there is also a `security-scan` test).
- [x] No external network calls and no model/API calls at runtime: only same-origin static data and images are loaded. LUMINA is a deterministic offline guide (a "mock AI": no model, no API key, no cost).
      Any future real model must be opt-in with a daily request cap (steering rule).
- [x] Strict Content-Security-Policy meta tag; no third-party scripts, fonts, trackers or CDNs.
- [x] No `eval`; DOM is built with `textContent` / `createElement`, never `innerHTML` with data (enforced by tests).
- [x] Rights allow-list enforced by validator, tests and a Kiro PreToolUse hook.
- [x] Static hosting only; no server, database or user data collected.

## Loving Grace Conscious AI Charter note
Loving Grace Technologies builds AI that serves people's understanding rather than replacing it. Here that means:
LUMINA never claims to be conscious, divine or authoritative; she separates documented fact from interpretation on
every answer; she cites her sources; she works without collecting anything about you; and the people who wrote the
texts (and the scholars who transcribed them) get the credit.

## Pre-existing work (disclosure)
This repository was created on Dec 2, 2026, during the Kiroween submission period. Reused from the same author's earlier
in-period prototype (Nov 6, 2026, `Bridgett50/sovereign-library-shelf`): the project name and concept, and the
modern-rendering wording of the 15 passages (lightly revised). No code was reused. Design: a new interpretation of
Bridgett's approved direction (design version 3 plus the projector from option 2). The original design images
were not recovered, so these visuals are not those originals.

## Project layout
```
.kiro/        specs, steering, hooks, agents, settings (MCP)
research/     sources.md (the only allowed facts), verification-log.md
data/         tablet.json (generated), rights-allowlist.json
src/          projector, LUMINA, provenance, credits modules
scripts/      build-data, validate, hook scripts
test/         node --test suites
kiro-logs/    raw Kiro session transcripts (stream-json)
```
