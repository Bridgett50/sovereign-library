# Builds the per-scene recorder step files from the narration timing (script.timed.json).
# usage: python3 gen_steps.py <script.timed.json> <outdir>
import json, sys
from pathlib import Path
sc = {s["id"]: s for s in json.load(open(sys.argv[1]))}
out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
LEAD, TAIL = 0.5, 0.6
def L(sid): return round(sc[sid]["dur"] + LEAD + TAIL, 2)
def sent(sid, i): return sc[sid]["sentences"][i][0] + LEAD
def slen(sid, i): a, b, _ = sc[sid]["sentences"][i]; return int((b - a) * 1000 + 300)
def cell(n, layer): return f'#passages li[data-n="{n}"] [data-layer="{layer}"]'
def center(n): return f"document.querySelector('#passages li[data-n=\"{n}\"]').scrollIntoView({{block:'center',behavior:'smooth'}})"
def click(sel): return f"document.querySelector({json.dumps(sel)}).click()"
def build(sid, events):
    """events: (t_click, dict) ; ring events start 0.45 s earlier so the ring is visible before the click."""
    steps, cur = [], 0.0
    for t, ev in sorted(events, key=lambda e: e[0]):
        start = t - (0.45 if "ring" in ev else 0)
        if start > cur + 0.05: steps.append({"wait": int((start - cur) * 1000)}); cur = start
        steps.append({**ev, "wait": 0}); cur = t
    steps.append({"wait": max(300, int((L(sid) - cur) * 1000))})
    (out / f"{sid}.json").write_text(json.dumps(steps, indent=1))
    return L(sid)

# s1: the room and the papyrus; the sheet scrolls slowly so the passages show
sheet = "document.querySelector('.sheet-inner')"
build("s1", [(3.0, {"js": f"{sheet}.scrollTo({{top:520,behavior:'smooth'}})"}),
             (7.2, {"js": f"{sheet}.scrollTo({{top:0,behavior:'smooth'}})"})])
# s2: the single path: Begin (choose), LUMINA, Examine
build("s2", [(sent("s2", 0) + 0.3, {"ring": "#begin-btn", "hold": 1600, "js": click("#begin-btn")}),
             (sent("s2", 2) + 0.2, {"ring": "#ctl-lumina", "hold": 1600, "js": click("#ctl-lumina")}),
             (sent("s2", 3) + 0.2, {"ring": "#ctl-examine", "hold": 1600, "js": click("#ctl-examine")})])
# s3: three layers and the three working controls (opens on passage 3 via its deep link)
build("s3", [(0.7, {"js": center(3)}),
             (sent("s3", 0), {"ring": "#column-heads", "hold": slen("s3", 0)}),
             (sent("s3", 1), {"ring": cell(3, "latin1541"), "hold": slen("s3", 1)}),
             (sent("s3", 2), {"ring": cell(3, "newtonNote"), "hold": 5000}),
             (sent("s3", 2) + 5.6, {"ring": "#passages li[data-n=\"3\"] .wording-link", "hold": 3000}),
             (sent("s3", 3), {"ring": cell(3, "modern"), "hold": slen("s3", 3)}),
             (sent("s3", 4), {"ring": "@10,470,360,420", "hold": slen("s3", 4)}),
             (sent("s3", 5) + 0.1, {"ring": "#ctl-reveal", "hold": 1000, "js": click("#ctl-reveal")}),
             (sent("s3", 5) + 1.2, {"ring": "#ctl-examine", "hold": 1000, "js": click("#ctl-examine")}),
             (sent("s3", 5) + 2.3, {"ring": "#ctl-compare", "hold": 1000, "js": click("#ctl-compare")})])
# s4: the finding. Passage 3 (meditatione vs mediation), then passage 2 (as above, so below)
build("s4", [(0.3, {"js": center(3)}),
             (sent("s4", 1), {"ring": cell(3, "latin1541"), "hold": slen("s4", 1)}),
             (sent("s4", 2), {"ring": cell(3, "newtonNote"), "hold": slen("s4", 2)}),
             (sent("s4", 3) - 0.2, {"js": click("#passages li[data-n=\"2\"] .num-btn") + ";" + center(2)}),
             (sent("s4", 3) + 0.9, {"ring": cell(2, "newtonNote"), "hold": slen("s4", 3) - 600}),
             (sent("s4", 4), {"ring": cell(2, "modern"), "hold": slen("s4", 4)})])
# s5: LUMINA is scripted and labels every statement
build("s5", [(sent("s5", 0), {"ring": "#ctl-lumina", "hold": 1200, "js": click("#ctl-lumina")}),
             (sent("s5", 1) + 0.2, {"js": "(()=>{const b=[...document.querySelectorAll('#lumina-mount button')].find(b=>/Fact vs/i.test(b.textContent)); b&&b.click()})()"}),
             (sent("s5", 1) + 2.0, {"js": "document.querySelector('.projector').scrollBy({top:260,behavior:'smooth'})"})])
# s6: phone view (390x844 at 2x): top of the page first, then scroll down and Copy link
build("s6", [(2.2, {"js": "document.getElementById('ctl-copy-link').scrollIntoView({block:'center',behavior:'smooth'})"}),
             (sent("s6", 1) + 1.4, {"ring": "#ctl-copy-link", "hold": 1000, "js": click("#ctl-copy-link")})])
print({k: L(k) for k in sc})
