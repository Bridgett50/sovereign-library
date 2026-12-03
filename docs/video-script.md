# Video script: "The Sovereign Library: First Working Shelf" (final cut, 2:15, under the 3:00 limit)

This script matches the delivered file `docs/demo/sovereign-library-demo.mp4` exactly: the narration column is the text that is spoken and captioned, scene by scene.

**Narration:** a synthetic voice (Kokoro text-to-speech, voice `af_heart`, speed 0.96), not a human recording. The same words are burned in as captions in a bar under the picture, and the end card says the voice is synthetic. No music.
**Picture:** the live site https://sovereign-library.onrender.com recorded at 1920x1080 in headless Chrome (gold rings mark the buttons being pressed; no green), plus cards rendered from real repo files and the real test run. Recorded Dec 2, 2026 after the manuscript-room redesign and the Indiana rights rework: no Indiana transcription appears on screen, only our own summaries and the link.
**Test count on the cards:** 393.

| Time | Picture | Narration and caption (exact words) |
|---|---|---|
| 0:00–0:11 | Live site already on screen: the sunlit manuscript room, the papyrus sheet, the brass projector. The sheet scrolls slowly to show the passages. | This is the Sovereign Library: a sunlit manuscript room, with one old text laid out on the table. It's the Emerald Tablet, fifteen short passages on a papyrus sheet. |
| 0:11–0:22 | Click Begin (choose a passage), Ask LUMINA, then Examine, with a gold ring on each button. | Getting started is one simple path. Choose a passage. Let LUMINA explain it. Then examine the real 1541 page it came from. |
| 0:22–0:45 | Opens on passage 3. Gold rings on the three column heads, the Latin cell, our Newton summary and its "Read Newton's wording at Indiana University" link, the modern cell, the brass lamp, then the Reveal, Examine and Compare buttons are pressed. | Every passage has three layers. The Latin, as printed in Nuremberg in 1541. A short summary, in our own words, of what Newton's manuscript shows, with a link to Indiana University's page, where you can read his wording. And a modern rendering we wrote. The brass lamp is just decoration. The working controls are Reveal, Examine and Compare. |
| 0:45–1:02 | Passage 3: ring on the Latin cell (meditatione), then on our Newton summary (mediation). Then passage 2: our summary and the modern line ("as above, so below" is in neither). | Here's the part that surprised us. Both Latin texts say meditatione, by meditation. Newton's English has mediation, one letter off. And the famous line, as above, so below? It's in neither. The text says that what's below is like what's above. |
| 1:02–1:12 | Ask LUMINA on passage 2: the panel says it is a scripted guide with no network or AI service; Fact vs speculation shows the Documented / Translation note / Interpretation labels. | LUMINA is a scripted guide, not an AI. She labels every line as documented, a translation note, or an interpretation. |
| 1:12–1:18 | Phone-width (390 px) recording of the live site: scroll to the controls, press Copy link. | It fits on a phone, too. And every passage has a link you can share, with one tap. |
| 1:18–1:26 | Card from the repo: the real `.kiro/specs/scroll-projector/requirements.md` excerpt and the five spec folders. | Kiro wrote the first version of this from specs. Five of them, each with requirements, a design, and a task list. |
| 1:26–1:35 | Card from the repo and the session log: `.kiro/hooks/rights-guard.json`, the steering file names, and the real refusal ("I'm a ghost, not a pirate…") from `kiro-logs/impl-4-guard-gap-and-hook-demo.jsonl`. | Steering files hold the rules, and a hook checks every write. Try to sneak in a source that isn't on the allow-list, and the ghost says no. |
| 1:35–1:43 | Card from the repo: `.kiro/agents/source-verifier.json` and `.kiro/settings/mcp.json`. | A research agent with a fetch server checked our wording against the sources online, and a second agent reviewed the whole build. |
| 1:43–1:58 | Card from BUILD-REPORT.md: what Kiro wrote (sessions 1-22, about 380 credits) versus hand work. | To be straight about it: Kiro wrote the specs, the first code, and the tests, about three hundred eighty credits in all. The final look, the papyrus, the layout and the rights fixes were hand work, with no Kiro session behind them. |
| 1:58–2:04 | Card with the real `node --test` and `node scripts/validate.mjs` output (393 tests). | The suite has three hundred ninety-three tests, and they all pass, with zero dependencies. |
| 2:04–2:15 | End card: live URL, repo, MIT, 393 tests, rights note, synthetic-voice note. | It's open source under the MIT license, built on public-domain sources, and the README has a short lesson plan for teachers. Come take a look. |

## How it was made (all in `docs/demo/tools/`)
1. `script.json` holds the narration. `tts.py` speaks it with Kokoro (some words are respelled for the voice only, e.g. *meditatione*, *Nuremberg*, *Kiro*, *LUMINA*; the captions use the normal spelling) and writes `script.timed.json` with sentence timings.
2. `gen_steps.py` turns those timings into recorder steps; `record.mjs` drives the live site and writes a screencast per scene (set `REC_W=390 REC_H=844 REC_DPR=2` for the phone scene).
3. `mkcards.py` renders the repo cards (specs, hook, agents and MCP, build report, test run, end card) from the real files.
4. `build.py` joins scenes, pads each narration to its scene, adds the caption bar and writes the MP4 (H.264 + AAC).
Frames at 5 s, 30 s, 60 s, 90 s, 120 s and the last second are in `docs/demo/frames/`.

## Honest notes
- The voice is synthetic. If a human voice-over is wanted, record the narration column and replace the audio track; the timing is about right at normal speaking speed.
- The video shows the final look as hand work, not Kiro (scene 10).
- Not uploaded anywhere; the YouTube link is added at submission.
