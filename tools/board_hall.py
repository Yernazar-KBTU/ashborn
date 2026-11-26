#!/usr/bin/env python3
"""Доска для арт-директора: концепты + 6 мест зала в пепле и после возрождения.
  python3 tools/board_hall.py <shoot_dir> <out.jpg>"""
import sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', 36)
W, pad, bg, n = 2400, 24, (12, 14, 34), 3
w = (W - pad * (n + 1)) // n
S = sys.argv[1].rstrip('/') + '/'
def tile(p): im = Image.open(p).convert('RGB'); return im.resize((w, int(im.height * w / im.width)))
rows = [("Концепты (планка)", ["concepts/approved/style_main.png", "art/concepts/tone/tone_deep.png", "concepts/approved/style_rebirth_wave.png"]),
        ("Пепел, места 1–3", [S + f"ash/frame_00{i}.png" for i in range(3)]), ("Пепел, места 4–6", [S + f"ash/frame_00{i}.png" for i in range(3, 6)]),
        ("Возрождение, места 1–3", [S + f"reborn/frame_00{i}.png" for i in range(3)]), ("Возрождение, места 4–6", [S + f"reborn/frame_00{i}.png" for i in range(3, 6)])]
blocks = []
for t, ps in rows:
    ims = [tile(p) for p in ps]; h = max(i.height for i in ims)
    b = Image.new('RGB', (W, h + 70), bg); d = ImageDraw.Draw(b); d.text((pad, 10), t, font=F, fill=(232, 236, 255))
    for k, i in enumerate(ims): b.paste(i, (pad + k * (w + pad), 60))
    blocks.append(b)
out = Image.new('RGB', (W, sum(b.height for b in blocks)), bg); y = 0
for b in blocks: out.paste(b, (0, y)); y += b.height
out.save(sys.argv[2], quality=88); print(sys.argv[2], out.size)
