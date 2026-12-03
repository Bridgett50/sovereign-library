# Video script — "The Sovereign Library: First Working Shelf" (target 2:40, hard limit < 3:00)

Rules: app on screen by 0:05. No spinners, no live typing, already loaded. On-screen captions. Jump cuts.
Music: none, or a track Bridgett owns/has licensed (rules forbid unlicensed music). No third-party logos except Kiro as required.
Narration: Bridgett's own voice, if she chooses to add one (the delivered cut has none). Recording: 1920x1080 browser at the live URL.

The delivered MP4 is captions-only, with no narration or music.

| Time | Picture | Caption copy (burned in; the video has no audio) | Caption |
|---|---|---|---|
| 0:00–0:05 | Live app already open: the sunlit manuscript room, the papyrus sheet and the brass projector. | "Long before screens, knowledge travelled on scrolls. Here is one, brought back to life." | The Sovereign Library: First Working Shelf |
| 0:05–0:20 | Click passage II on the sheet. Reveal shows the passage in the projector panel. | "The Emerald Tablet: fifteen short lines, printed in Nuremberg in 1541, and studied and copied by Isaac Newton himself. Pick a line and the projector shows it." | Select → Reveal |
| 0:20–0:35 | Press A+ twice (Enlarge), then Examine: the real 1541 Nuremberg page appears with the line's region marked, plus provenance and the rights badge. | "Enlarge it. Examine it: this is the actual page printed in Nuremberg in 1541, public domain, with every source cited." | Enlarge → Examine (real 1541 page) |
| 0:35–1:00 | LUMINA panel: a short opening line, then a plain explanation. Labels visible: Documented / Translation note / Interpretation. | "Meet LUMINA, the library's scripted guide. She is not an AI. She puts a plain explanation first, and always tells you which part is fact and which part is a guess." | LUMINA: a scripted guide, not an AI |
| 1:00–1:30 | **"Kiro surprised me" beat.** Compare: Latin 1541 vs Newton's English on passage III. LUMINA truth note highlights *meditatione* vs "mediation". Then passage II: truth note "'As above, so below' is not in either text." | "Here's the moment that surprised us. Both Latin texts say *meditatione*: meditation. Newton's English has *mediation*. One letter, a different idea. And the famous phrase 'as above, so below'? It isn't in either witness. The Tablet says what's below is *like* what's above." | Latin: meditatione · Newton: mediation · "As above, so below": not in the text |
| 1:30–1:45 | Deep study toggle: full provenance and rights, every citation, the list of interpretations. | "Everyday readers get one clear path. Researchers flip on deep study: full provenance, every citation, the list of interpretations." | Deep study mode |
| 1:45–2:20 | Cut to editor / GitHub: `.kiro/specs/scroll-projector/requirements.md` (EARS), `.kiro/steering/lumina-voice.md`, `.kiro/hooks/rights-guard.json`, then terminal showing the hook blocking a fake source with "I'm a ghost, not a pirate." Then `.kiro/agents/source-verifier.json` + `.kiro/settings/mcp.json` and the verification log. | "Kiro wrote the first version from specs: five of them, requirements to design to tasks. Steering files hold LUMINA's voice and a public-domain allow-list. A hook guards every write: try to sneak in a copyrighted translation and the ghost refuses. A custom Kiro agent with a fetch MCP server checked our wording against Newton's manuscript transcription online; we link to it instead of copying it." | Specs · Steering · Hooks · Custom agent · MCP |
| 2:20–2:40 | Back to app on a phone-size frame; test count; live URL and repo URL. | "Open source, with sources you can check, and it fits on your phone. The first working shelf of a library anyone can walk into. Built with Kiro." | Live URL · GitHub repo · MIT |

Recording checklist: hard refresh before recording; reduced-motion OFF; zoom browser 110%; hide bookmarks bar; terminal pre-typed commands run via history (no live typing on camera).

## As delivered (final cut, 2:48, captions only)
**Out of date in places.** The MP4 was recorded on Dec 2, 2026 from the live site after the first papyrus-room restyle. Since then the look was redone by hand (darker papyrus, a projector beam onto the sheet, controls under the sheet) and the Newton layer was rewritten to summaries with links. The video was **not** re-recorded, so its frames show the earlier interface and its Newton column still shows the old text. Any caption or card that says "373 tests", "Newton's English" as a displayed column, or a lantern or night-library look is superseded by the live site. The current suite has 393 tests and five specs. Captions only, no narration or music.
| Segment | What is on screen |
|---|---|
| 0:00-1:15 | Live app (earlier look): Begin, projector reveal, select passage 3, Enlarge, Examine (1541 page), LUMINA, the *meditatione* / "mediation" and "as above, so below" truth notes, Compare, Deep study |
| 1:15-1:40 | Open `#passage-3` directly, Copy link, Examine, Chicago/MLA citation block, Copy citation (with the clipboard-blocked fallback box) |
| 1:40-2:48 | Kiro on screen: spec cards (5 specs), steering, hook refusal, custom agent + MCP, verification log, 373 tests passing, end card with live URL, repo and MIT |
Tools used to record and assemble it are in `docs/demo/tools/`. The recorder's click highlights were changed to a warm gold after the review; that change has not been used in a recording.
