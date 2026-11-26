#!/usr/bin/env python3
"""Цифры света и глубины (урок d04) по кадрам съёмки и по концептам.
  python3 tools/lightcheck.py <shoot_dir>   (папки ash/ и reborn/ с frame_*.png)
Метрики: медиана яркости; доля пересвета (L>245); углы/центр (яркость углов к центру);
оттенок света на верхах опор (самые светлые 3% пикселей нижней половины);
«квадратный свет» — длинные прямые горизонтальные/вертикальные перепады яркости."""
import sys, json, glob
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
CONCEPTS = ["concepts/approved/style_main.png", "art/concepts/tone/tone_deep.png", "concepts/approved/style_rebirth_wave.png"]


def metrics(path):
    im = Image.open(path).convert("RGB").resize((640, 360))
    a = np.asarray(im).astype(float)
    L = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    H, W = L.shape
    c = L[H // 3:2 * H // 3, W // 3:2 * W // 3].mean()
    corners = np.mean([L[:H // 5, :W // 5].mean(), L[:H // 5, -W // 5:].mean(), L[-H // 5:, :W // 5].mean(), L[-H // 5:, -W // 5:].mean()])
    low = a[H // 2:].reshape(-1, 3); Ll = L[H // 2:].reshape(-1)
    top = low[Ll >= np.percentile(Ll, 97)].mean(axis=0)
    # квадратный свет: перепад яркости по размытому кадру вдоль длинной прямой
    Lb = np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(float)
    dy = np.abs(np.diff(Lb, axis=0)); dx = np.abs(np.diff(Lb, axis=1))
    rows = ((dy > 6).mean(axis=1) > 0.45).sum(); cols = ((dx > 6).mean(axis=0) > 0.45).sum()
    return {"median": round(float(np.median(L)), 1), "over%": round(float((L > 245).mean() * 100), 2),
            "corners/center": round(float(corners / max(c, 1)), 2), "top_tint": "#%02x%02x%02x" % tuple(top.astype(int)),
            "square_rows": int(rows), "square_cols": int(cols)}


def main():
    d = Path(sys.argv[1]); res = {"concepts": {}, "ash": {}, "reborn": {}}
    for c in CONCEPTS:
        res["concepts"][Path(c).stem] = metrics(ROOT / c)
    for st in ("ash", "reborn"):
        for f in sorted(glob.glob(str(d / st / "frame_*.png"))):
            res[st][Path(f).stem] = metrics(f)
    (d / "lightcheck.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
    def row(name, m): print(f"  {name:22s} медиана {m['median']:5.1f}  пересвет {m['over%']:5.2f}%  углы/центр {m['corners/center']:.2f}  верх опор {m['top_tint']}  квадрат: {m['square_rows']}г/{m['square_cols']}в")
    for k, v in res.items():
        print(k + ":")
        for n, m in v.items(): row(n, m)
        if k != "concepts" and v:
            print(f"  {'СРЕДНЕЕ':22s} медиана {np.mean([m['median'] for m in v.values()]):5.1f}  углы/центр {np.mean([m['corners/center'] for m in v.values()]):.2f}  квадратных перепадов {sum(m['square_rows'] + m['square_cols'] for m in v.values())}")


if __name__ == "__main__":
    main()
