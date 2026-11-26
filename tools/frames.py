#!/usr/bin/env python3
"""Нарезка спрайт-листа от Codex в игровой лист (урок d05, без видео).
  python3 tools/frames.py <raw.png> <name> <N> <size> [--loop] [--fps 12]   size: sqrt(площади фигуры) в px игры (бег = эталон), или -высота
→ public/assets/hero/<name>.png (кадры в ряд) и <name>.json {fw, fh, ax, ay, n, fps, loop}
Шаги: вырезка пурпура → кадры по пустым столбцам → опора: ступни (низ) и центр корпуса →
подгонка цвета к эталону (art/hero/kair_ref_cut.png) → общий размер ячейки → стык петли."""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "art/hero/kair_ref_cut.png"


def cutout(arr):
    r, g, b = (arr[..., k].astype(int) for k in range(3))
    k = np.minimum(r, b) - g
    alpha = np.clip(1 - (k - 30) / 70, 0, 1)
    spill = np.clip(k, 0, None)
    rgb = np.stack([np.clip(r - spill, 0, 255), g, np.clip(b - spill, 0, 255)], -1)
    return np.dstack([rgb, alpha * 255]).astype(float)


def stats(a):
    m = a[..., 3] > 200
    px = a[..., :3][m]
    return px.mean(0), px.std(0) + 1e-3


def main():
    args = sys.argv[1:]
    raw, name, n, height = args[0], args[1], int(args[2]), float(args[3])
    loop = "--loop" in args
    fps = int(args[args.index("--fps") + 1]) if "--fps" in args else 12
    A = cutout(np.array(Image.open(raw).convert("RGB")))
    occ = (A[..., 3] > 60).sum(axis=0) > 2
    spans, x = [], 0
    while x < len(occ):
        if occ[x]:
            s = x
            while x < len(occ) and occ[x]: x += 1
            spans.append([s, x])
        x += 1
    # склеиваем мелкие куски (искры, кончик серпа) с ближайшим кадром
    while len(spans) > n:
        gaps = [spans[i + 1][0] - spans[i][1] for i in range(len(spans) - 1)]
        i = int(np.argmin(gaps)); spans[i] = [spans[i][0], spans[i + 1][1]]; del spans[i + 1]
    if len(spans) != n:
        print(f"ОШИБКА: нашёл {len(spans)} кадров вместо {n}"); return 2
    frames = []
    for x0, x1 in spans:
        f = A[:, x0:x1]
        ys, xs = np.where(f[..., 3] > 128)
        y0, y1 = ys.min(), ys.max()
        band = (ys > y0 + 0.45 * (y1 - y0)) & (ys < y0 + 0.75 * (y1 - y0))
        ox = xs[band].mean() if band.any() else xs.mean()
        frames.append((f[y0:y1 + 1, :], ox, y1 - y0))
    # масштаб: по площади фигуры (не зависит от позы): медиана sqrt(площади) → AREA_REF (с листа бега);
    # если height_px < 0 — по высоте |height_px|
    if height < 0:
        sc = -height / np.median([h for *_, h in frames])
    else:
        sub = frames[int(args[args.index("--scale-from") + 1]):] if "--scale-from" in args else frames
        sc = height / np.median([np.sqrt((f[..., 3] > 128).sum()) for f, *_ in sub])
    rm, rs = stats(np.array(Image.open(REF).convert("RGBA")).astype(float))
    out = []
    for f, ox, _ in frames:
        im = Image.fromarray(f.astype(np.uint8))
        im = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
        a = np.array(im).astype(float)
        m, s = stats(a)
        adj = (a[..., :3] - m) / s * (0.5 * s + 0.5 * rs) + (0.5 * m + 0.5 * rm)  # подгонка цвета к эталону наполовину
        if "--no-color" in args: adj = a[..., :3]
        a[..., :3] = np.where(a[..., 3:] > 0, adj, a[..., :3]).clip(0, 255)
        out.append((a, ox * sc))
    L = max(ox for a, ox in out) + 8; R = max(a.shape[1] - ox for a, ox in out) + 8
    U = max(a.shape[0] for a, _ in out) + 8
    fw, fh = int(np.ceil(L + R)), int(np.ceil(U + 4))
    sheet = np.zeros((fh, fw * n, 4), np.uint8)
    for i, (a, ox) in enumerate(out):
        px = int(round(L - ox)) + i * fw; py = int(U - a.shape[0])
        sheet[py:py + a.shape[0], px:px + a.shape[1]] = a.astype(np.uint8)
    d = ROOT / "public/assets/hero"; d.mkdir(parents=True, exist_ok=True)
    Image.fromarray(sheet).save(d / f"{name}.png", optimize=True)
    meta = {"fw": fw, "fh": fh, "ax": round(L / fw, 4), "ay": round(U / fh, 4), "n": n, "fps": fps, "loop": loop}
    (d / f"{name}.json").write_text(json.dumps(meta))
    reg = ROOT / "src/data/hero_anims.json"
    allm = json.loads(reg.read_text()) if reg.exists() else {}
    allm[name] = meta
    reg.write_text(json.dumps(allm, indent=1))
    # стык петли: разница последний→первый против средней разницы соседних кадров
    cells = [sheet[:, i * fw:(i + 1) * fw, 3].astype(float) / 255 for i in range(n)]
    diffs = [np.abs(cells[i] - cells[(i + 1) % n]).mean() for i in range(n)]
    seam = diffs[-1]; mean = float(np.mean(diffs[:-1]))
    print(f"{name}: {n} кадров {fw}x{fh}, опора ({meta['ax']}, {meta['ay']}), масштаб {sc:.3f}"
          + (f", стык петли {seam / mean:.2f}× от среднего шага ({'OK' if seam / mean < 1.6 else 'РЫВОК'})" if loop else ""))


if __name__ == "__main__":
    sys.exit(main() or 0)
