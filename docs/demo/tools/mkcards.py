# Cards for the demo video, rendered from REAL repo files. Warm palette (umber, cream, gold, rubric).
# usage: python3 mkcards.py <repo-root> <outdir>      (needs google-chrome)
import html, subprocess, sys, textwrap, json, re
from pathlib import Path
repo = Path(sys.argv[1]); out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
CSS = """
html{background:#f1e6cc}
body{margin:0;width:1920px;height:1080px;font-family:'Noto Serif','DejaVu Serif',serif;color:#3a2410;
 background:radial-gradient(circle at 30% 20%,#f8efd9,#eadcb9 60%,#dcc99c)}
.k{position:absolute;left:90px;top:54px;color:#8c2f17;font-size:30px;letter-spacing:.06em}
.t{position:absolute;left:90px;top:98px;color:#3a2410;font-size:54px;font-weight:700}
.panel{position:absolute;top:205px;bottom:70px;border:2px solid #8a6a2e;border-radius:22px;background:#2b1d0e;overflow:hidden}
.h{background:#4a3318;padding:14px 26px;font:700 25px 'DejaVu Sans Mono',monospace;color:#f3dfae}
.b{padding:16px 6px;font:26px/1.42 'DejaVu Sans Mono',monospace;color:#f3e7c9}
.l{padding:1px 24px;white-space:pre}.hi{background:#6b4a1e;color:#fff3cf}
.note{position:absolute;left:90px;right:90px;bottom:22px;font-size:25px;color:#5a3d1c}
"""
def wrap(body, width):
    lines = []
    for l in body.split("\n"):
        lines += textwrap.wrap(l, width, subsequent_indent="   ", break_long_words=False, replace_whitespace=False) or [""]
    return lines
def pane(x, w, header, body, hi=(), width=None, top=205):
    width = int((w - 70) / 15.8)
    rows = "".join(f'<div class="l{" hi" if i in hi else ""}">{html.escape(l) or "&nbsp;"}</div>' for i, l in enumerate(wrap(body, width)))
    return f'<div class="panel" style="left:{x}px;width:{w}px;top:{top}px"><div class="h">{html.escape(header)}</div><div class="b">{rows}</div></div>'
def shot(name, inner, extra=""):
    p = Path(f"/tmp/vid-{name}.html")
    p.write_text(f"<html><head><meta charset='utf-8'><style>{CSS}{extra}</style></head><body>{inner}</body></html>")
    subprocess.run(["google-chrome","--headless=new","--no-sandbox","--disable-gpu","--hide-scrollbars","--window-size=1920,1080",f"--screenshot={out}/{name}.png",f"file://{p}"],stderr=subprocess.DEVNULL, check=True)
def read(rel): return (repo/rel).read_text()
def head(kicker, title): return f'<div class="k">{html.escape(kicker)}</div><div class="t">{html.escape(title)}</div>'

# 1. spec card: real requirements text + the five spec folders
req = read(".kiro/specs/scroll-projector/requirements.md")
m = re.search(r"### Requirement 4: Passage Selection.*?(?=### Requirement 5)", req, re.S)
excerpt = re.sub(r"\n\n+", "\n", m.group(0).strip()).replace("#### Acceptance Criteria", "Acceptance criteria")
specs = sorted(p.name for p in (repo/".kiro/specs").iterdir() if p.is_dir())
shot("spec", head(f"Kiro spec mode · {len(specs)} specs · requirements → design → tasks", "The spec Kiro wrote before the code")
  + pane(80, 1130, ".kiro/specs/scroll-projector/requirements.md", excerpt, hi={6,7}, width=74)
  + pane(1240, 600, ".kiro/specs/", "\n".join(f"{s}/" for s in specs) + "\n\neach one has:\n   requirements.md\n   design.md\n   tasks.md", width=44))

# 2. hook card: real hook config + the real refusal from the Kiro session log
hook = json.loads(read(".kiro/hooks/rights-guard.json"))["hooks"][0]
hooktxt = json.dumps({k: hook[k] for k in ("name","trigger","matcher","action")}, indent=2)
steer = "\n".join(f"{p.name}" for p in sorted((repo/".kiro/steering").glob("*.md")))
refusal = ('Tool "fs_write" was intercepted by PreToolUse hooks before execution.\n\n'
 "I'm a ghost, not a pirate. That source isn't on the allow-list.\n"
 'data/tablet.json: passage 1 / layer modern: sourceId "steele-singer-1928" is not on the allow-list\n\n'
 "The tool was NOT executed.")
shot("hook", head("Steering + hooks · the rights-guard refusal, quoted from the session log", "A hook that checks every write")
  + pane(80, 760, ".kiro/hooks/rights-guard.json", hooktxt + "\n\nsteering files Kiro loads every session:\n" + steer, width=44)
  + pane(870, 970, "kiro-logs/impl-4-guard-gap-and-hook-demo.jsonl (hook output)", refusal, hi={3,4}, width=62))

# 3. agents + MCP, real config
sv = json.loads(read(".kiro/agents/source-verifier.json"))
svshow = {k: sv[k] for k in ("name","allowedTools","toolsSettings")}
mcp = read(".kiro/settings/mcp.json")
shot("agents", head("Custom agents + MCP", "A verifier agent with a fetch MCP server")
  + pane(80, 900, ".kiro/agents/source-verifier.json", json.dumps(svshow, indent=2) + "\n(its only write: research/verification-log.md)\nsecond agent: judge-qc (independent review)", width=56)
  + pane(1000, 840, ".kiro/settings/mcp.json", mcp, width=50))

# 4. honest card: real BUILD-REPORT lines
br = read("BUILD-REPORT.md")
tot = re.search(r"Total, sessions 1–22:[^\n]*", br).group(0)
tot = re.sub(r"\*\*", "", tot).split(", plus")[0]
kiro = "Kiro CLI, sessions 1 to 22 (BUILD-REPORT.md):\n\n" + tot + "\n\nWrote the five specs, the first versions of the code, and the tests."
hand = ("Hand work, no Kiro session (BUILD-REPORT.md):\n\nThe final look: darker papyrus, the projector beam, the layout.\n"
        "The rights rework: Indiana's Newton transcription removed, our own summaries plus links.\n"
        "The review fixes and these docs.")
shot("honest", head("Honest build note", "Who wrote what")
  + pane(80, 900, "Kiro", kiro, width=58) + pane(1000, 840, "By hand", hand, width=52)
  + '<div class="note">The raw Kiro logs are all committed in kiro-logs/. They were recorded before the rights change.</div>')

# 5. tests card: real run
tests = (Path(sys.argv[3]) if len(sys.argv) > 3 else Path("/workspace/kiroween/video3/testout.txt")).read_text().strip()
shot("tests", head("Tests run on every save (hook) · zero dependencies", "The test suite")
  + pane(80, 1760, "$ node --test && node scripts/validate.mjs", tests, hi={0,2}, width=100))

# 6. end card
n = re.search(r"ℹ tests (\d+)", tests).group(1)
shot("end", f"""<div style="text-align:center;padding-top:230px">
<div style="font-size:78px;font-weight:700;color:#3a2410">The Sovereign Library: First Working Shelf</div>
<div style="margin-top:36px;font-size:46px;color:#8c2f17">sovereign-library.onrender.com</div>
<div style="margin-top:34px;font-size:38px">github.com/Bridgett50/sovereign-library &nbsp;·&nbsp; MIT &nbsp;·&nbsp; {n} tests passing</div>
<div style="margin-top:34px;font-size:32px">1541 print and Khunrath engraving: public domain. Newton's wording: linked from Indiana University, not copied.</div>
<div style="margin-top:14px;font-size:32px">Room and papyrus art: the owner's ChatGPT concept art, decorative only.</div>
<div style="margin-top:34px;font-size:34px">Bridgett Sanders · Loving Grace Technologies · Kiroween 2026</div>
<div style="margin-top:22px;font-size:28px;color:#5a3d1c">Narration is a synthetic voice (Kokoro text-to-speech).</div></div>""")
print("cards done, tests =", n)
