#!/usr/bin/env python3
"""Нарезка листа предметов на пурпуре в пары спрайтов (пепел / возрождение) с общей рамкой.
  python3 tools/props.py <ash.png> <reborn.png> <scale> name1 name2 ...  → public/assets/props/<name>_{ash,reborn}.webp
Предметы разделены пустыми столбцами пурпура; опора спрайта — низ рамки."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def cutout(arr):
    r, g, b = (arr[..., k].astype(int) for k in range(3))
    k = np.minimum(r, b) - g
    alpha = np.clip(1 - (k - 25) / 70, 0, 1)
    spill = np.clip(k, 0, None)
    rgb = np.stack([np.clip(r - spill, 0, 255), g, np.clip(b - spill, 0, 255)], -1).astype(np.uint8)
    return np.dstack([rgb, (alpha * 255).astype(np.uint8)])


def main():
    ash_p, reb_p, scale, *names = sys.argv[1:]
    scale = float(scale)
    A = cutout(np.array(Image.open(ash_p).convert("RGB")))
    B = cutout(np.array(Image.open(reb_p).convert("RGB").resize(Image.open(ash_p).size)))
    occ = (A[..., 3] > 40).any(axis=0) | (B[..., 3] > 40).any(axis=0)
    spans, x = [], 0
    while x < len(occ):
        if occ[x]:
            s = x
            while x < len(occ) and occ[x]: x += 1
            if x - s > 12: spans.append((s, x))
        x += 1
    while len(spans) > len(names):  # склеить ближайшие куски (дымка, мелкие искры рядом с предметом)
        gaps = [spans[i + 1][0] - spans[i][1] for i in range(len(spans) - 1)]; i = gaps.index(min(gaps))
        spans[i] = (spans[i][0], spans[i + 1][1]); del spans[i + 1]
    if len(spans) != len(names):
        print(f"нашёл {len(spans)} предметов, а имён {len(names)}: {spans}"); return 2
    out = ROOT / "public" / "assets" / "props"; out.mkdir(parents=True, exist_ok=True)
    for (x0, x1), n in zip(spans, names):
        rows = ((A[:, x0:x1, 3] > 40) | (B[:, x0:x1, 3] > 40)).any(axis=1)
        y0, y1 = np.where(rows)[0][[0, -1]]
        for tag, src in (("ash", A), ("reborn", B)):
            im = Image.fromarray(src[y0:y1 + 1, x0:x1])
            im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
            im.save(out / f"{n}_{tag}.webp", quality=92)
        print(f"{n}: {round((x1 - x0) * scale)}x{round((y1 - y0) * scale)}")


if __name__ == "__main__":
    sys.exit(main() or 0)
