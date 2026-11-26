#!/usr/bin/env python3
"""Нарезка v2: сетка кадров (ряды × столбцы) от Codex → игровой лист.
  python3 tools/frames2.py <raw.png> <name> <rows> <cols> [--scale 1.0] [--fps 14] [--loop] [--take a:b] [--debug]
Опора: ступни = нижняя точка тёмных пикселей тела; по горизонтали — центр тёмных пикселей у ступней.
→ public/assets/hero/<name>.png + запись в src/data/hero_anims.json"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent


def cutout(arr):
    r, g, b = (arr[..., k].astype(int) for k in range(3))
    k = np.minimum(r, b) - g
    alpha = np.clip(1 - (k - 30) / 70, 0, 1)
    spill = np.clip(k, 0, None)
    rgb = np.stack([np.clip(r - spill, 0, 255), g, np.clip(b - spill, 0, 255)], -1)
    return np.dstack([rgb, alpha * 255]).astype(float)


def spans(occ, min_len=8, min_gap=6):
    out, x = [], 0
    while x < len(occ):
        if occ[x]:
            s = x
            while x < len(occ) and occ[x]: x += 1
            out.append([s, x])
        x += 1
    merged = []
    for s in out:
        if merged and s[0] - merged[-1][1] < min_gap: merged[-1][1] = s[1]
        else: merged.append(s)
    return [s for s in merged if s[1] - s[0] >= min_len]


def main():
    a = sys.argv[1:]
    raw, name, rows, cols = a[0], a[1], int(a[2]), int(a[3])
    opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
    scale, fps, loop = opt("--scale", 1.0), opt("--fps", 14), "--loop" in a
    A = cutout(np.array(Image.open(raw).convert("RGB")))
    rs = spans((A[..., 3] > 60).sum(axis=1) > 3, min_len=40, min_gap=12)
    if len(rs) != rows:
        print(f"ОШИБКА: рядов {len(rs)} вместо {rows}: {rs}"); return 2
    frames = []
    for y0, y1 in rs:
        band = A[y0:y1]
        for thr in (1, 3, 6, 10, 15, 22):  # порог занятости столбца: цепь и искры не должны склеивать кадры
            cs = spans((band[..., 3] > 60).sum(axis=0) > thr, min_len=20, min_gap=10)
            if len(cs) >= cols: break
        while len(cs) > cols:  # склеить ближайшие куски (искры, хвост смаза)
            gaps = [cs[i + 1][0] - cs[i][1] for i in range(len(cs) - 1)]; i = int(np.argmin(gaps))
            cs[i] = [cs[i][0], cs[i + 1][1]]; del cs[i + 1]
        if len(cs) != cols:
            print(f"ОШИБКА: в ряду {len(frames) // cols + 1} кадров {len(cs)} вместо {cols}"); return 2
        for x0, x1 in cs:
            f = band[:, x0:x1]
            v = f[..., :3].max(axis=2)
            dark = (f[..., 3] > 160) & (v < 110)
            if "--nofeet" in a: dark = f[..., 3] > 100  # эффекты: опора — низ всей фигуры
            ys, xs = np.where(dark)
            feet = ys.max() if len(ys) else f.shape[0] - 1
            near = ys > feet - 0.12 * f.shape[0]
            ox = xs[near].mean() if near.any() else f.shape[1] / 2
            op = np.where(f[..., 3] > 40)
            top = op[0].min()
            frames.append((f[top:feet + 6], ox, feet - top))
    take = a[a.index("--take") + 1].split(":") if "--take" in a else None
    if take: frames = frames[int(take[0]):int(take[1])]
    out = []
    for f, ox, fy in frames:
        im = Image.fromarray(f.astype(np.uint8))
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
        out.append((np.array(im), ox * scale, fy * scale))
    L = max(ox for _, ox, _ in out) + 6; R = max(f.shape[1] - ox for f, ox, _ in out) + 6
    U = max(fy for _, _, fy in out) + 6; D = max(f.shape[0] - fy for f, _, fy in out) + 2
    fw, fh = int(np.ceil(L + R)), int(np.ceil(U + D))
    n = len(out)
    sheet = np.zeros((fh, fw * n, 4), np.uint8)
    for i, (f, ox, fy) in enumerate(out):
        px = int(round(L - ox)) + i * fw; py = int(round(U - fy))
        sheet[py:py + f.shape[0], px:px + f.shape[1]] = f
    d = ROOT / "public/assets" / (a[a.index("--dir") + 1] if "--dir" in a else "hero"); d.mkdir(parents=True, exist_ok=True)
    Image.fromarray(sheet).save(d / f"{name}.png", optimize=True)
    meta = {"fw": fw, "fh": fh, "ax": round(L / fw, 4), "ay": round(U / fh, 4), "n": n, "fps": fps, "loop": loop}
    reg = ROOT / (a[a.index("--reg") + 1] if "--reg" in a else "src/data/hero_anims.json"); allm = json.loads(reg.read_text()) if reg.exists() else {}
    meta["v2"] = True
    allm[name] = meta; reg.write_text(json.dumps(allm, indent=1))
    if "--debug" in a:
        dbg = Image.fromarray(sheet).convert("RGBA"); bgi = Image.new("RGBA", dbg.size, (30, 30, 50, 255)); bgi.alpha_composite(dbg)
        dr = ImageDraw.Draw(bgi)
        for i in range(n):
            cx, cy = i * fw + L, U; dr.line([cx - 12, cy, cx + 12, cy], fill=(0, 255, 0), width=2); dr.line([cx, cy - 12, cx, cy + 12], fill=(0, 255, 0), width=2)
            dr.rectangle([i * fw, 0, (i + 1) * fw - 1, fh - 1], outline=(80, 80, 120))
        bgi.save(f"/private/tmp/claude-501/-Users-user-Desktop-ashborn/11cf2bf9-5059-448d-8a38-19a600f92f9e/scratchpad/prev/{name}_dbg.png")
    print(f"{name}: {n} кадров {fw}x{fh}, опора ({meta['ax']}, {meta['ay']})")


if __name__ == "__main__":
    sys.exit(main() or 0)
