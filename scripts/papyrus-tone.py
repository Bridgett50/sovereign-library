#!/usr/bin/env python3
"""Measure the papyrus art so the contrast test can sample the real picture instead of frozen hex values.

Node has no WebP decoder, so this script (Python + Pillow) decodes each papyrus WebP, takes the text area
(the middle of the sheet, where the passages sit), keeps the opaque pixels and records the darkest 0.5 percent
and the mean tone. It writes test/fixtures/papyrus-tone.json together with each file's SHA-256, and
test/restyle-papyrus-tone.test.mjs fails if a WebP changes without this script being re-run.

    python3 scripts/papyrus-tone.py
"""
import hashlib, json, pathlib
from PIL import Image
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ["assets/art/papyrus-sheet.webp", "assets/art/papyrus-tall.webp"]
TEXT_AREA = {"left": 0.10, "right": 0.90, "top": 0.15, "bottom": 0.85}  # fractions of the picture
DARK_FRACTION = 0.005


def luminance(rgb):
    c = rgb / 255.0
    c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722


def hex_of(rgb):
    r, g, b = (int(round(v)) for v in rgb)
    return f"#{r:02x}{g:02x}{b:02x}"


out = {"textArea": TEXT_AREA, "darkFraction": DARK_FRACTION, "files": {}}
for rel in FILES:
    path = ROOT / rel
    data = path.read_bytes()
    img = np.array(Image.open(path).convert("RGBA")).astype(float)
    h, w, _ = img.shape
    area = img[int(h * TEXT_AREA["top"]):int(h * TEXT_AREA["bottom"]), int(w * TEXT_AREA["left"]):int(w * TEXT_AREA["right"])]
    px = area[area[..., 3] >= 250][:, :3]
    lum = luminance(px)
    k = max(1, int(len(lum) * DARK_FRACTION))
    darkest = px[np.argsort(lum)[:k]].mean(axis=0)
    out["files"][rel] = {
        "sha256": hashlib.sha256(data).hexdigest(),
        "size": [w, h],
        "opaqueShare": round(float((area[..., 3] >= 250).mean()), 4),
        "darkest": hex_of(darkest),
        "mean": hex_of(px.mean(axis=0)),
    }
(ROOT / "test/fixtures/papyrus-tone.json").write_text(json.dumps(out, indent=2) + "\n")
print(json.dumps(out, indent=2))
