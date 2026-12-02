# Scripted accessibility audit (Dec 2, 2026, 12:05 PM CT)

Method: scripted headless Chrome (Chrome DevTools Protocol) against the local build, at 1440x900 and 375x812. Tool: `tools/shoot.mjs` in the project workspace (not part of the app). Results:

| Check | Result |
|---|---|
| Focusable controls in tab order (first run) | 32. Order: skip link → Credits → **Begin with passage 1** → passage buttons 1–15 → projector controls → LUMINA |
| Controls with no accessible name | 0 |
| Images without `alt` | 0 |
| `<html lang>` | `en`; Latin text marked `lang="la"` |
| Focus after Begin / Reveal | moves to the view heading ("Passage I"); status says "Passage 1 revealed" |
| Focus after Examine | heading "Examine passage 3"; status "Passage 3 examined" |
| Focus after Compare | first control of the compare form (radio "Two layers of the selected passage") |
| Focus after Credits | dialog heading "Image credits" |
| Live regions | one short polite status line (plus the zoom output); neither the LUMINA answer nor the provenance panel body is a live region |
| 375 px layout | controls wrap, no horizontal clipping, "Jump to LUMINA" link after selection |
| Reduced motion | `prefers-reduced-motion` disables the unroll and beam animations (tested in `test/projector-page.test.mjs`) |

**Fix after this audit:** the provenance panel body (`.provenance-body`) had `aria-live="polite"`, which made a second large live region that this audit had not mentioned. It is removed. The view is announced by the short status line and the focus move to the view heading; a unit test checks that the provenance body carries no `aria-live`. This fix is covered by the scripted tests only, not by a screen-reader run.

**Not done (stated plainly):** no session with a real screen reader (NVDA, JAWS or VoiceOver) and no test with disabled users. Those are the next accessibility step.

## Note, Dec 2, 2026: Papyrus Reading Room restyle
The restyle added decorative layers only: a CSS background image, the brass projector sprite (`.projector-device`), its lens glow and the beam haze. All are `aria-hidden`, take no pointer events and have no text. No control, link or focusable element was added or moved, `index.html` is unchanged, and every new animation or transition is switched off under `prefers-reduced-motion: reduce`. Checks and what was not covered: [papyrus-room-verification.md](papyrus-room-verification.md).
