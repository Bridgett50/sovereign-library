> **Superseded.** This record covers the first papyrus-room restyle (a night look with a lantern projector sprite). The look was redone by hand on Dec 2, 2026 (sunlit manuscript room, papyrus sheet, bench projector). Its measurements describe the earlier version.

# Papyrus Reading Room: verification record (Dec 2, 2026)

Method: `python3 -m http.server` plus scripted headless Chrome 156 (DevTools Protocol), at 1280x900 and 375x812, with and
without `prefers-reduced-motion: reduce`. States: idle, passage 3 selected, Reveal, Examine, and a fresh load followed by
"Begin with passage 1". Servers and the temporary script were removed afterwards.

| Check | 1280 px | 375 px | Reduced motion |
|---|---|---|---|
| No horizontal scroll (`scrollWidth` <= viewport) | yes (1265 of 1280, the difference is the scrollbar) | yes (375 of 375) | yes, both widths |
| No console error or exception | yes | yes | yes |
| Sprite placement | top-right corner of the projector panel, lens facing left | small (6.5rem), centred above the controls | same |
| Beam apex within 0.75rem of the lens glow | yes, 0 px apart (apex and lens centre both at 1055.7, 180.2) | yes, 0 px apart (139.9, 6307.1) | same |
| Beam opacity idle / chosen / revealed / examined | 0.35 / 0.60 / 0.90 / 0.90 | same | same end values; `animation-name` is `none` for beam and lens |
| Lens glow opacity idle / chosen / revealed | 0.55 / 0.85 / 1 | same | same |
| Beam visibly brighter at each level | yes (`papyrus-beam-levels.png`) | yes | n/a |
| Papyrus close-up readable, grain visible | yes (2x close-up inspected) | yes | n/a |
| Credits dialog: credit line and note | one block after the figures, no art thumbnails (2 figures, 0 art images) | not opened | n/a |
| First screen has one primary action | yes: only "Begin with passage 1" is a visible `.btn-primary` | yes | n/a |
| Touch targets 44 px or more | yes for every button and input; one inline text link (a source URL, 748x22) is shorter and was already in the page | yes, none smaller | n/a |
| The three art images carry no readable text | yes: blurred beige room with an arched window; brass lantern with no lettering; pale haze | | |

Notes.
- The credit line also appears as the first sentence of the `concept-art-chatgpt-2026` row in "Text and image sources",
  because that row is built from the allow-list `what` ("Concept art generated with ChatGPT for Loving Grace Technologies") plus
  a full stop. The standalone credit paragraph and the note each appear once.
- The lens glow keyframes (`lens-glow`) animate scale only. An opacity keyframe would override the three selection levels.
- The beam haze mask was drawn so that its tip sits on the apex: its width is `--lens-x / 0.89` from the panel's left edge
  (the design's `right: -12.36%` would have put the tip at the panel's right edge, not at the lens).
- On a phone the sprite is centred, so `--lens-x` becomes `calc(50% - var(--sprite-w) * 0.458)` at 480 px and below.

Screenshots: `docs/screenshots/papyrus-desktop.png`, `papyrus-mobile-375.png`, `papyrus-beam-levels.png`, `papyrus-credits.png`.

## Not checked
- A real screen-reader pass.
- A physical phone, Safari and Firefox (the CSS mask and `@supports` fallback were not seen in them).
- Widths at or below 340 px in a browser (the hidden-sprite rule is covered by a static test only).
- Credits dialog at 375 px.
