import html, subprocess, textwrap
def card(name, kicker, title, header, body, hi=None, wrap=108):
    lines=[]
    for l in body.split("\n"):
        lines += textwrap.wrap(l, wrap, subsequent_indent="   ") or [""]
    rows="".join(f'<div class="l{" hi" if hi and i in hi else ""}">{html.escape(l) or "&nbsp;"}</div>' for i,l in enumerate(lines))
    open(f"/tmp/{name}.html","w").write(f'''<html style="background:#050f0c"><body style="margin:0;background:#050f0c;width:1920px;height:1080px;font-family:DejaVu Serif,serif;color:#e8dfc8">
<div style="position:absolute;left:90px;top:56px;color:#7fe0b0;font-size:30px">{html.escape(kicker)}</div>
<div style="position:absolute;left:90px;top:100px;color:#f0c870;font-size:50px;font-weight:700">{html.escape(title)}</div>
<div style="position:absolute;left:80px;right:80px;top:205px;bottom:80px;border:2px solid #2f6a55;border-radius:22px;background:#0d1714;overflow:hidden">
<div style="background:#13271f;padding:16px 28px;font:700 27px DejaVu Sans Mono,monospace;color:#cfeee0">{html.escape(header)}</div>
<div style="padding:18px 8px;font:25px/1.45 DejaVu Sans Mono,monospace">{rows}</div></div>
<style>.l{{padding:1px 24px;white-space:pre}}.hi{{background:#1f4d3c}}</style></body></html>''')
    subprocess.run(["google-chrome","--headless=new","--no-sandbox","--disable-gpu","--hide-scrollbars","--window-size=1920,1080",f"--screenshot=cards/{name}.png",f"file:///tmp/{name}.html"],stderr=subprocess.DEVNULL)

card("c1-spec","Kiro spec mode · 4 specs · EARS requirements → design → tasks","The spec Kiro wrote before any code",".kiro/specs/scroll-projector/requirements.md",
"""### Requirement 4: Passage Selection

**User Story:** As a visitor, I want to pick any of the 15 passages, so that I can direct the projector at the part of the tablet I am curious about.

#### Acceptance Criteria

1. WHEN a Select_Action names a Passage number between 1 and 15, THE Projector_State SHALL set the selected Passage to that number.
2. IF a Select_Action names a Passage number outside the range 1 to 15, THEN THE Projector_State SHALL reject the Select_Action and retain the previously selected Passage.
3. THE Projector_State SHALL expose the currently selected Passage number to subscribers, including the LUMINA_Extension_Point.""",hi={8})
card("c1b-cite","The 4th spec: cite-and-link · written by Kiro, tests first","Deep links and citations, spec to code",".kiro/specs/cite-and-link/requirements.md",
"""### Requirement 3: Copy a link

**User Story:** As a reader, I want a Copy link button, so that I can share the exact passage.

#### Acceptance Criteria

1. THE Deep_Link_Module SHALL build the link as location.origin + location.pathname + location.search + "#passage-N" from explicit arguments, with no read of the window object.
2. WHEN the reader activates Copy link with passage N selected, THE Library SHALL copy that link to the clipboard and set the Status_Line to "Link copied".
3. IF the clipboard API is missing or rejects the write, THEN THE Library SHALL show the link in a read-only, focusable, labelled text field that has its text selected.
4. WHEN no passage is selected, THE Library SHALL disable Copy link and expose the reason in its accessible description.""",hi={7,8})
card("c6-tests","Tests run on every save (hook) · zero dependencies","Kiro-written test suite","$ node --test && node scripts/validate.mjs",
"""ℹ tests 318
ℹ pass 318
ℹ fail 0

The shelf is clean: allow-list, data and assets all check out.""".replace("ℹ","#"),hi={1,4})
open("/tmp/c9.html","w").write('''<html style="background:#050f0c"><body style="margin:0;background:#050f0c;width:1920px;height:1080px;font-family:DejaVu Serif,serif;text-align:center;color:#d8d2c0">
<div style="margin-top:300px;color:#f0c870;font-size:74px;font-weight:700">The Sovereign Library: First Working Shelf</div>
<div style="margin-top:34px;color:#7fe0b0;font-size:44px">sovereign-library.onrender.com</div>
<div style="margin-top:34px;font-size:40px">github.com/Bridgett50/sovereign-library &nbsp;·&nbsp; MIT &nbsp;·&nbsp; 318 tests passing</div>
<div style="margin-top:34px;font-size:36px">Public-domain sources: De Alchemia (1541) · Isaac Newton, Keynes MS 28 · Khunrath (1609)</div>
<div style="margin-top:34px;font-size:36px">Bridgett Sanders · Loving Grace Technologies · Kiroween 2026</div></body></html>''')
subprocess.run(["google-chrome","--headless=new","--no-sandbox","--disable-gpu","--hide-scrollbars","--window-size=1920,1080","--screenshot=cards/c9-end.png","file:///tmp/c9.html"],stderr=subprocess.DEVNULL)
