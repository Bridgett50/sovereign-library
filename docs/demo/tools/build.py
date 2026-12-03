# Assembles the demo video: app recordings + cards + narration (Kokoro TTS) + captions in a bottom band.
# usage: python3 build.py <workdir> <out.mp4>
# <workdir> holds: script.timed.json, audio/<id>.wav, rec/<id>/list.txt (app scenes), cards/<name>.png
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
wd = Path(sys.argv[1]); out = Path(sys.argv[2])
LEAD, TAIL = 0.5, 0.6
sc = json.load(open(wd / "script.timed.json"))
seg = wd / "seg"; seg.mkdir(exist_ok=True)
def run(*a): subprocess.run([str(x) for x in a], check=True, stderr=subprocess.DEVNULL)
FF = ["ffmpeg", "-y", "-loglevel", "error"]
VENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30"]
def L(s): return round(s["dur"] + LEAD + TAIL, 2)

# warm background for the phone scene
bg = Image.new("RGB", (1920, 1080), (241, 230, 204))
d = ImageDraw.Draw(bg)
f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf", 40)
d.text((120, 470), "Phone view", font=f, fill=(58, 36, 16))
d.text((120, 530), "390 px wide, same live site", font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf", 30), fill=(90, 61, 28))
bg.save(wd / "phone-bg.png")

for s in sc:
    if s["kind"] != "card":   # recorder writes list.txt with paths relative to the cwd; make them absolute
        lp = wd / "rec" / s["id"] / "list.txt"
        lp.write_text(lp.read_text().replace("file 'rec/", f"file '{wd}/rec/"))
    o = seg / f"{s['id']}.mp4"; t = L(s)
    if s["kind"] == "app":
        run(*FF, "-f", "concat", "-safe", "0", "-i", wd / "rec" / s["id"] / "list.txt",
            "-vf", "fps=30,scale=1920:1080,tpad=stop_mode=clone:stop_duration=6", "-t", t, *VENC, o)
    elif s["kind"] == "phone":
        run(*FF, "-loop", "1", "-i", wd / "phone-bg.png", "-f", "concat", "-safe", "0", "-i", wd / "rec" / s["id"] / "list.txt",
            "-filter_complex", "[1:v]fps=30,scale=-2:940,pad=iw+20:ih+20:10:10:color=0x2b1d0e,tpad=stop_mode=clone:stop_duration=6[p];[0:v][p]overlay=(W-w)/2+360:(H-h)/2:shortest=0",
            "-t", t, *VENC, o)
    else:
        run(*FF, "-loop", "1", "-i", wd / "cards" / f"{s['card']}.png",
            "-vf", f"scale=1920:1080,fade=t=in:st=0:d=0.3,fade=t=out:st={t-0.3}:d=0.3", "-t", t, *VENC, o)
    # narration padded to the scene length
    run(*FF, "-i", wd / "audio" / f"{s['id']}.wav", "-af", f"adelay={int(LEAD*1000)}|{int(LEAD*1000)},apad,atrim=0:{t}", "-ar", "48000", "-ac", "2", seg / f"{s['id']}.wav")

(seg / "v.txt").write_text("".join(f"file '{seg}/{s['id']}.mp4'\n" for s in sc))
(seg / "a.txt").write_text("".join(f"file '{seg}/{s['id']}.wav'\n" for s in sc))
run(*FF, "-f", "concat", "-safe", "0", "-i", seg / "v.txt", "-c", "copy", seg / "all.mp4")
run(*FF, "-f", "concat", "-safe", "0", "-i", seg / "a.txt", "-c", "copy", seg / "all.wav")

# captions (ASS), one event per narrated sentence
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); return f"{h}:{m:02d}:{x % 60:05.2f}"
ev, off = [], 0.0
for s in sc:
    for a, b, txt in s["sentences"]:
        ev.append(f"Dialogue: 0,{ts(off+LEAD+a)},{ts(off+LEAD+b+0.15)},Cap,,0,0,0,,{txt}")
    off += L(s)
(seg / "caps.ass").write_text("""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Noto Serif,38,&H00D9EBF3,&H00D9EBF3,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,2,110,110,22,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n")
run(*FF, "-i", seg / "all.mp4", "-i", seg / "all.wav",
    "-vf", f"scale=1728:972,pad=1920:1080:96:0:color=0x2b1d0e,subtitles={seg}/caps.ass",
    "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest", out)
print("built", out, round(sum(L(s) for s in sc), 1), "s")
