#!/usr/bin/env python3
"""Обработка готовых генераций очереди: враги, босс, Чирик, механизмы, предметы Храма, ролики, заставка → public/assets."""
import json, subprocess
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
def run(*a): r = subprocess.run(["python3", *map(str, a)], cwd=ROOT, capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-300:])
def webp(src, dst, w=None):
    s = ROOT / src
    if not s.exists(): return
    im = Image.open(s).convert("RGB")
    if w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    d = ROOT / dst; d.parent.mkdir(parents=True, exist_ok=True); im.save(d, quality=88, method=6); print("→", dst)
F2 = "tools/frames2.py"
for k, sc in (("crawler", 0.8), ("shade", 0.8), ("guard", 0.8)):
    if (ROOT / f"art/enemies/{k}_sheet.png").exists():
        run(F2, f"art/enemies/{k}_sheet.png", k, 2, 6, "--fps", 10, "--scale", sc, "--dir", "enemies", "--reg", "src/data/enemy_anims.json")
if (ROOT / "art/npc/chirik_sheet.png").exists():
    run(F2, "art/npc/chirik_sheet.png", "chirik", 2, 6, "--fps", 10, "--scale", 0.7, "--dir", "enemies", "--reg", "src/data/enemy_anims.json")
B = [("morn_idle_walk", [("idle", "0:4"), ("walk", "4:8")]), ("morn_attacks", [("sweep", "0:4"), ("slam", "4:8")]),
     ("morn_special", [("orbs", "0:4"), ("hurt", "4:5"), ("phase", "5:7"), ("dead", "7:8")])]
for src, outs in B:
    if (ROOT / f"art/boss/{src}.png").exists():
        for name, take in outs:
            run(F2, f"art/boss/{src}.png", f"morn_{name}", 2, 4, "--fps", 8, "--scale", 0.9, "--take", take, "--dir", "boss", "--reg", "src/data/boss_anims.json")
if (ROOT / "art/props/mechanisms_raw.png").exists():
    run("tools/props.py", "art/props/mechanisms_raw.png", "art/props/mechanisms_raw.png", 0.6, "mech_bridge", "mech_lift", "mech_grate", "mech_hbrazier")
if (ROOT / "art/props/temple_props_reborn.png").exists():
    run("tools/props.py", "art/props/temple_props.png", "art/props/temple_props_reborn.png", 0.72, "statueT", "urnT", "brazierT", "rubbleT", "crystalT")
for i in ("cs01_1", "cs01_2", "cs01_3", "cs01_4", "cs02_1", "cs02_2", "cs03_1", "cs03_2"):
    webp(f"art/cutscenes/{i}.png", f"public/assets/cutscenes/{i}.webp", 2400)
webp("art/title/title_bg.png", "public/assets/title/title_bg.webp", 2200)
run("tools/manifest.py")
