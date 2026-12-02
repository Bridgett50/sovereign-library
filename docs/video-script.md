# Video script — "The Sovereign Library: First Working Shelf" (target 2:40, hard limit < 3:00)

Rules: app on screen by 0:05. No spinners, no live typing, already loaded. On-screen captions. Jump cuts.
Music: none, or a track Bridgett owns/has licensed (rules forbid unlicensed music). No third-party logos except Kiro as required.
Narration: Bridgett's voice (or AI voice clearly disclosed). Recording: 1920x1080 browser at the live URL.

The delivered MP4 is captions-only, with no narration or music.

| Time | Picture | Caption copy (burned in; the video has no audio) | Caption |
|---|---|---|---|
| 0:00–0:05 | Live app already open: library at night, the scroll unrolls, emerald projector glows. | "Long before screens, knowledge travelled on scrolls. Tonight, we bring one back to life." | The Sovereign Library: First Working Shelf |
| 0:05–0:20 | Click passage II on the scroll. Projector beam lights; Reveal shows the hologram of the passage. | "The Emerald Tablet: fifteen short lines, printed in Nuremberg in 1541, and copied and translated by Isaac Newton himself. Pick a line and the projector lights it up." | Select → Reveal |
| 0:20–0:35 | Press A+ twice (Enlarge), then Examine: the real 1541 Nuremberg page appears with the line's region marked, plus provenance and the rights badge. | "Enlarge it. Examine it: this is the actual page printed in Nuremberg in 1541, public domain, with every source cited." | Enlarge → Examine (real 1541 page) |
| 0:35–1:00 | LUMINA panel: spooky opening line, then plain explanation. Labels visible: Documented / Translation note / Interpretation. | "Meet LUMINA, the library's ghost. She scares you first, then makes it easy. And she always tells you which part is fact and which part is a guess." | LUMINA: scare me, then make it easy |
| 1:00–1:30 | **"Kiro surprised me" beat.** Compare: Latin 1541 vs Newton's English on passage III. LUMINA truth note highlights *meditatione* vs "mediation". Then passage II: truth note "'As above, so below' is not in either text." | "Here's the moment that surprised us. Both Latin texts say *meditatione*: meditation. Newton's English says *mediation*. One letter, a different idea. And the famous phrase 'as above, so below'? It isn't in either witness. The Tablet says what's below is *like* what's above." | Latin: meditatione · Newton: mediation · "As above, so below": not in the text |
| 1:30–1:45 | Deep study toggle: Newton's own Latin copy beside the 1541 print, variant notes, full citations. | "Everyday seekers get one clear path. Researchers flip on deep study: both Latin witnesses side by side, every variant, every citation." | Deep study mode |
| 1:45–2:20 | Cut to editor / GitHub: `.kiro/specs/scroll-projector/requirements.md` (EARS), `.kiro/steering/lumina-voice.md`, `.kiro/hooks/rights-guard.json`, then terminal showing the hook blocking a fake source with "I'm a ghost, not a pirate." Then `.kiro/agents/source-verifier.json` + `.kiro/settings/mcp.json` and the verification log. | "Kiro built it from specs: three of them, requirements to design to tasks. Steering files hold LUMINA's voice and a public-domain allow-list. A hook guards every write: try to sneak in a copyrighted translation and the ghost refuses. A custom Kiro agent with a fetch MCP server checked our texts against Newton's manuscript transcription." | Specs · Steering · Hooks · Custom agent · MCP |
| 2:20–2:40 | Back to app on a phone-size frame; tests passing count; live URL and repo URL. | "Open source, public domain, works on your phone. The first working shelf of a library anyone can walk into. Built with Kiro." | Live URL · GitHub repo · MIT |

Recording checklist: hard refresh before recording; reduced-motion OFF; zoom browser 110%; hide bookmarks bar; terminal pre-typed commands run via history (no live typing on camera).

## As delivered (final cut, 2:48, captions only)
The MP4 was re-recorded on Dec 2, 2026 (after the papyrus-room restyle went live) from https://sovereign-library.onrender.com, so it shows the brass lantern, papyrus scroll and limestone-room night look. Same tools as before (`docs/demo/tools/`). Captions only, no narration or music.
| Segment | What is on screen |
|---|---|
| 0:00-1:15 | Live app: Begin, projector reveal, select passage 3, Enlarge, Examine (1541 page), LUMINA, the *meditatione* / "mediation" and "as above, so below" truth notes, Compare, Deep study |
| 1:15-1:40 | New: open `#passage-3` directly, Copy link, Examine, Chicago/MLA citation block, Copy citation (with the clipboard-blocked fallback box) |
| 1:40-2:48 | Kiro on screen: spec card (5 specs), the cite-and-link spec card, the papyrus-room-restyle spec card, steering, hook refusal, custom agent + MCP, verification log, 373 tests passing, end card with live URL, repo and MIT |
Tools used to record and assemble it are in `docs/demo/tools/`.
