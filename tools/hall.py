#!/usr/bin/env python3
"""Зал одной картиной (урок d03): разметка на #FF00FF → картина поверх → подгонка ±3 px.

  python3 tools/hall.py markup <hall.json>              → art/halls/<id>/markup_full.png и markup_pN.png
  python3 tools/hall.py prompt <hall.json> <N> ash|reborn → печатает промпт части N
  python3 tools/hall.py fit <hall.json> <N> <painting.png> <ash|reborn>
        → art/halls/<id>/<state>_pN_aligned.png (RGB на пурпуре) и _cut.png (RGBA); печатает сдвиг каждой опоры
  python3 tools/hall.py stitch <hall.json> <ash|reborn> → public/assets/halls/<id>/<state>.webp
  python3 tools/hall.py far <hall.json> <painting.png> <ash|reborn> → public/assets/halls/<id>/far_<state>.webp
Цепочка возрождения: fit (каждая часть) → nudge (если нужно) → grade (камень) → moss (мох) → stitch; даль: far → coolfar.
"""
import json, sys, statistics
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
MAG = (255, 0, 255)
TOL = 3


def load_hall(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def art_dir(h):
    d = ROOT / "art" / "halls" / h["id"]; d.mkdir(parents=True, exist_ok=True); return d


def pub_dir(h):
    d = ROOT / "public" / "assets" / "halls" / h["id"]; d.mkdir(parents=True, exist_ok=True); return d


# ---------------------------------------------------------------- markup
def cmd_markup(hp):
    h = load_hall(hp)
    im = Image.new("RGB", (h["width"], h["height"]), MAG)
    d = ImageDraw.Draw(im)
    sup_after = [s for s in h.get("supports", []) if s["kind"] == "roots" or (s["kind"] == "chain" and s["y"] > 0)]
    for s in h.get("supports", []):
        if s in sup_after:
            continue
        if s["kind"] == "pillar":
            d.rectangle([s["x"], s["y"], s["x"] + s["w"], s["y"] + s["h"]], fill=(84, 88, 120))
        elif s["kind"] == "chain":
            for y in range(s["y"], s["y"] + s["h"], 34):
                d.rounded_rectangle([s["x"] - 9, y, s["x"] + 9, y + 30], radius=8, outline=(52, 54, 80), width=6)
        elif s["kind"] == "roots":
            import math
            for k, (x0, y0, ln) in enumerate(s["strands"]):
                pts = [(x0 + 10 * math.sin(t / 28 + k) * min(1, t / 40), y0 + t) for t in range(0, ln, 6)]
                d.line(pts, fill=(60, 52, 70), width=max(4, 9 - k))
    for s in h["solids"]:
        x, y, w, hh = s["x"], s["y"], s["w"], s["h"]
        body = (107, 111, 142)
        if s.get("brokenRight") or s.get("brokenLeft"):
            # верх ровный до края, ниже кладка обломана ступенями внутрь
            steps = [(0, 70), (25, 150), (70, 999)]
            poly = []
            if s.get("brokenRight"):
                r = x + w
                poly = [(x, y), (r, y)]
                yy = y
                for dx, dy in steps:
                    ny = min(y + dy, y + hh); poly += [(r - dx, yy), (r - dx, ny)]; yy = ny
                poly += [(x, y + hh)]
            else:
                poly = [(x, y), (x + w, y), (x + w, y + hh)]
                yy = y + hh; pts = []
                yy = y
                left = [(x, y)]
                for dx, dy in steps:
                    ny = min(y + dy, y + hh); left += [(x + dx, yy), (x + dx, ny)]; yy = ny
                poly += list(reversed(left))
            d.polygon(poly, fill=body)
        else:
            d.rounded_rectangle([x, y, x + w, y + hh], radius=18, fill=body)
        d.rounded_rectangle([x, y, x + w, y + 22], radius=10, fill=(196, 202, 228))  # светлый верх
    import math
    for s in sup_after:
        if s["kind"] == "roots":
            for k, (x0, y0, ln) in enumerate(s["strands"]):
                pts = [(x0 + 10 * math.sin(t / 28 + k) * min(1, t / 40), y0 + t) for t in range(0, ln, 6)]
                d.line(pts, fill=(60, 52, 70), width=max(4, 9 - k))
        else:
            for y in range(s["y"], s["y"] + s["h"], 34):
                d.rounded_rectangle([s["x"] - 9, y, s["x"] + 9, y + 30], radius=8, outline=(52, 54, 80), width=6)
    out = art_dir(h)
    im.save(out / "markup_full.png")
    for i, (a, b) in enumerate(h["parts"]):
        im.crop((a, 0, b, h["height"])).save(out / f"markup_p{i}.png")
    print(f"markup: {out}/markup_full.png и {len(h['parts'])} частей")


# ---------------------------------------------------------------- prompt
def objects_in_part(h, i):
    a, b = h["parts"][i]; W = b - a; H = h["height"]
    res = []
    for s in sorted(h["solids"], key=lambda s: s["x"]):
        x0, x1 = max(s["x"], a), min(s["x"] + s["w"], b)
        if x1 <= x0:
            continue
        res.append((s, round((x0 - a) / W * 100), round((x1 - a) / W * 100), round(s["y"] / H * 100)))
    return res


NAMES = {"floor": "long floor of thick masonry built from big separate rounded stones", "ledge": "stone ledge block",
         "hanging": "massive stone slab platform", "dais": "raised stone step"}


def cmd_prompt(hp, i, state):
    h = load_hall(hp); i = int(i)
    objs = objects_in_part(h, i)
    lines = []
    for n, (s, l, r, t) in enumerate(objs, 1):
        lines.append(f"{n}. {NAMES[s['kind']]} from {l}% to {r}% of the frame width, its walkable top at {t}% of the frame height; held by {s['hold']}.")
    a, b = h["parts"][i]
    empty = []
    xs = sorted([(max(s['x'], a) - a, min(s['x'] + s['w'], b) - a) for s, *_ in objs])
    cur = 0
    for x0, x1 in xs:
        if x0 - cur > 80:
            empty.append(f"{round(cur / (b - a) * 100)}%–{round(x0 / (b - a) * 100)}%")
        cur = max(cur, x1)
    if (b - a) - cur > 80:
        empty.append(f"{round(cur / (b - a) * 100)}%–100%")
    gap = f" The columns {', '.join(empty)} of the frame width are an EMPTY PIT: flat magenta from the top edge to the bottom edge, no bridge." if empty else ""
    temple = h.get("zone") == "temple"
    if state == "ash":
        p = f"""Image 1 is the layout of one hall of our 2D side-view platformer on flat magenta #FF00FF. Image 2 (and image 3 if given) is another layer of this same game: it sets the STYLE only, not the content.
Repaint image 1 as one complete painted layer, pixel-aligned: every object stays on the same pixels and keeps the same size. Objects from left to right:
{chr(10).join(lines)}
Do not zoom in, do not re-frame, do not move, scale or crop anything. Every walkable top stays on the same horizontal line as in the layout.{gap}
Do not add new platforms, towers, walls, pipes, roofs or debris. Nothing hangs in the air: pillars and masonry reach down to their base or the bottom edge, chains reach the top edge.
{"Temple of the Eclipse, dark sacred architecture: deep violet and indigo stone, dim silver-violet eclipse inlays (a black disc with a thin pale corona) instead of gold suns," if temple else "Ash world under the Eclipse,"} living masonry like a hand-painted game level: every block is built from BIG SEPARATE rounded stones of slightly different sizes and shades with deep soft seams between them, a few chipped corners, dark iron brackets, bolts and big iron rings set into the stone; gold sun-ornament inlays here and there. On EVERY walkable top lies a THICK soft pale ash cap (like heavy snow) that bulges over the front edge and droops down in soft rounded overhangs and drips; the cap is the lightest shape in the frame with a crisp readable top edge, and the walkable top line stays straight and continuous at the layout height. The thin dark lines hanging below the floor edges are dead roots and a chain dangling down into the pit. A few cold dead embers in the ash. Style: soft stylized painterly, slightly cartoony like Ori and Trine, big brush strokes, rounded simplified shapes, no fine cracks, no grunge; {"darker, more violet stone than the ash ruins" if temple else "saturated cold violet-blue and indigo stone"}. Light: one cold pale key light from the upper left, the lower part of the masonry falls into deep turquoise-indigo shadow, the bottom edge almost dark.
Background: the whole magenta area stays flat pure #FF00FF. Draw nothing there: no sky, no walls, no landscape, no shadows, no glow, no marks, including inside gaps and under arches. No characters, no text. Same aspect ratio as image 1 (16:9)."""
    else:
        p = f"""Image 1 is one painted layer of a hall of our 2D side-view platformer on flat magenta #FF00FF (ash state). Image 2 only shows the colour mood of the reborn world in this game — do not copy its content or composition.
Pixel-aligned season edit of image 1: only the objects of this hall. Every stone, block, pillar, chain and inlay stays on the same pixels with the same silhouette. Do not move, crop, zoom or mirror. Walkable tops and open gaps do not change.{gap} Nothing new: no extra ledges, planks, blocks, stumps, trees or chains.
Change only the state, ash → rebirth (match the reborn colours of image 2): remove all ash caps, ash dust and dead embers; the stone becomes WARM SANDY-GOLDEN stone with light peach-cream highlights and soft violet shadows (clean and bright, not brown, not muddy); juicy bright green moss in the seams; a lush thick carpet of bright moss and short grass with many small yellow, orange and white flowers lies on every walkable top where the ash cap was (same shape and thickness as the ash cap, the same rounded overhangs); many fresh green vines with leaves and small flowers hang from block edges; the dead roots in the pit become living green roots with leaves; iron stays dark iron. Same painted manner, the same cold key light from the upper left, plus soft warm bounce light from below.
Everything outside the objects stays flat pure #FF00FF, including gaps. No characters, no text. Same aspect ratio as image 1."""
    print(p)


# ---------------------------------------------------------------- fit
def opaque_mask(arr):
    r, g, b = (arr[..., k].astype(int) for k in range(3))
    mag = (np.minimum(r, b) - g > 70) & (r > 130) & (b > 130)
    return ~mag


def dilate(m, n):
    m = m.copy(); done = 0; step = 1
    while done < n:
        s = min(step, n - done)
        mm = m.copy()
        mm[s:, :] |= m[:-s, :]; mm[:-s, :] |= m[s:, :]
        mm[:, s:] |= mm[:, :-s].copy(); mm[:, :-s] |= mm[:, s:].copy()
        m = mm; done += s; step *= 2
    return m


def measure_tops(mask, h, i, dy_extra=0):
    a, b = h["parts"][i]
    res = []
    for s in h["solids"]:
        x0, x1 = max(s["x"], a) - a, min(s["x"] + s["w"], b) - a
        if x1 - x0 < 60:
            continue
        c0, c1 = x0 + (x1 - x0) // 4, x1 - (x1 - x0) // 4
        tops = []
        covers = [(o["x"] - a - 20, o["x"] + o["w"] - a + 20) for o in h["solids"] + [q for q in h.get("supports", []) if q["kind"] == "pillar"]
                  if o is not s and o.get("y", 0) < s["y"] and "w" in o]
        for c in range(c0, c1, 4):
            if any(l <= c <= r for l, r in covers):
                continue
            y0, y1 = max(0, s["y"] - 90), min(mask.shape[0] - 8, s["y"] + 90)
            col = mask[y0:y1 + 8, c]
            for k in range(0, y1 - y0):
                if col[k:k + 8].all():
                    tops.append(y0 + k); break
        if tops:
            res.append((s["id"], s["y"], int(statistics.median(tops)) - s["y"]))
    return res


def cmd_fit(hp, i, painting, state):
    h = load_hall(hp); i = int(i)
    a, b = h["parts"][i]; W, H = b - a, h["height"]
    ref = np.array(Image.open(art_dir(h) / f"markup_p{i}.png").convert("RGB"))
    mref = opaque_mask(ref)
    src = Image.open(painting).convert("RGB")
    nh = round(src.height * W / src.width)
    src = src.resize((W, nh), Image.LANCZOS)
    arr = np.array(src)
    mp = opaque_mask(arr)
    best = (-1, 0)
    for dy in range(-60, 61):
        canvas = np.zeros((H, W), bool)
        ys0, ys1 = max(0, -dy), min(nh, H - dy)
        canvas[ys0 + dy:ys1 + dy] = mp[ys0:ys1]
        inter = (canvas & mref).sum(); uni = (canvas | mref).sum()
        iou = inter / max(uni, 1)
        if iou > best[0]:
            best = (iou, dy)
    iou, dy = best
    out = np.zeros((H, W, 3), np.uint8); out[...] = MAG
    ys0, ys1 = max(0, -dy), min(nh, H - dy)
    out[ys0 + dy:ys1 + dy] = arr[ys0:ys1]
    mask = opaque_mask(out)
    tops = measure_tops(mask, h, i)
    print(f"часть {i} ({state}): IoU {iou:.3f}, вертикальный сдвиг картины {dy:+d} px, масштаб {W / Image.open(painting).width:.3f}")
    ok = True
    for sid, y, d in tops:
        flag = "OK" if abs(d) <= TOL else "СДВИГ"
        ok &= abs(d) <= TOL
        print(f"  {sid}: верх в разметке {y}, в картине {y + d}  сдвиг {d:+d} px  {flag}")
    # вырезка: альфа по силе пурпура, де-спилл, чистка вдали от разметки и в пустых столбцах
    r, g, bb = (out[..., k].astype(int) for k in range(3))
    k = np.minimum(r, bb) - g
    alpha = np.clip(1 - (k - 25) / 70, 0, 1)
    near = dilate(mref, 40)
    alpha[~near] = 0
    empty_cols = ~mref.any(axis=0)
    alpha[:, empty_cols] = 0
    spill = np.clip(k, 0, None)
    rgb = np.stack([np.clip(r - spill, 0, 255), g, np.clip(bb - spill, 0, 255)], -1).astype(np.uint8)
    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    d = art_dir(h)
    aligned = rgb.copy(); aligned[alpha < 0.5] = MAG
    Image.fromarray(aligned).save(d / f"{state}_p{i}_aligned.png")
    Image.fromarray(rgba).save(d / f"{state}_p{i}_cut.png")
    (d / f"{state}_p{i}_fit.json").write_text(json.dumps({"iou": iou, "dy": dy, "tops": tops, "ok": bool(ok)}, ensure_ascii=False))
    print("ИТОГ:", "все опоры в пределах ±3 px" if ok else "есть сдвиги больше ±3 px")
    return 0 if ok else 3


def cmd_stitch(hp, state):
    h = load_hall(hp)
    full = Image.new("RGBA", (h["width"], h["height"]), (0, 0, 0, 0))
    for i, (a, b) in enumerate(h["parts"]):
        f = art_dir(h) / f"{state}_p{i}_cut.png"
        if not f.exists():  # часть ещё не нарисована — склеиваем то, что есть
            full = full.crop((0, 0, a, h["height"])); break
        full.alpha_composite(Image.open(f).convert("RGBA"), (a, 0))
    full.save(pub_dir(h) / f"{state}.webp", quality=90, method=6)
    full.save(art_dir(h) / f"{state}_full.png")
    print(f"stitch: public/assets/halls/{h['id']}/{state}.webp")


def cmd_far(hp, painting, state):
    h = load_hall(hp); p = h["farParallax"]
    fw = round(1920 + (h["width"] - 1920) * p); fh = round(1080 + (h["height"] - 1080) * p)
    src = Image.open(painting).convert("RGB")
    sc = max(fw / src.width, fh / src.height)
    src = src.resize((round(src.width * sc), round(src.height * sc)), Image.LANCZOS)
    x0 = (src.width - fw) // 2; y0 = (src.height - fh) // 2
    far = src.crop((x0, y0, x0 + fw, y0 + fh))
    ash_fit = art_dir(h) / "far_ash_fit.png"
    if state != "ash" and ash_fit.exists():  # подгонка двойника к пепельной дали
        A = np.array(Image.open(ash_fit).convert("L").resize((fw // 4, fh // 4)), float)
        best = None
        for dy in range(-6, 7):
            for dx in range(-6, 7):
                bx0, by0 = x0 + dx * 4, y0 + dy * 4
                if bx0 < 0 or by0 < 0 or bx0 + fw > src.width or by0 + fh > src.height:
                    continue
                B = np.array(src.crop((bx0, by0, bx0 + fw, by0 + fh)).convert("L").resize((fw // 4, fh // 4)), float)
                ga, gb = np.abs(np.diff(A, axis=1)), np.abs(np.diff(B, axis=1))
                e = np.abs(ga - gb).mean()
                if best is None or e < best[0]:
                    best = (e, dx * 4, dy * 4)
        _, dx, dy = best
        far = src.crop((x0 + dx, y0 + dy, x0 + dx + fw, y0 + dy + fh))
        print(f"двойник дали: сдвиг к пепельной {dx:+d},{dy:+d} px")
    far.save(pub_dir(h) / f"far_{state}.webp", quality=88, method=6)
    far.save(art_dir(h) / f"far_{state}_fit.png")
    print(f"far: {fw}x{fh} → public/assets/halls/{h['id']}/far_{state}.webp")


def cmd_nudge(hp, i, state, sid, dy):
    """Сдвиг одного блока (опора + его колонна) по вертикали в выровненной картине без новой генерации."""
    h = load_hall(hp); i = int(i); dy = int(dy)
    a, b = h["parts"][i]
    s = next(x for x in h["solids"] if x["id"] == sid)
    sup = [x for x in h.get("supports", []) if x["for"] == sid and x["kind"] == "pillar"]
    x0 = max(s["x"] - 12, a) - a; x1 = min(s["x"] + s["w"] + 12, b) - a
    y0 = max(0, s["y"] - 60); y1 = max([s["y"] + s["h"] + 30] + [p["y"] + p["h"] - 4 for p in sup])
    d = art_dir(h)
    for kind in ("aligned", "cut"):
        f = d / f"{state}_p{i}_{kind}.png"
        im = np.array(Image.open(f))
        box = im[y0:y1, x0:x1].copy()
        clear = np.array([255, 0, 255] if im.shape[2] == 3 else [0, 0, 0, 0], np.uint8)
        im[y0:y1, x0:x1] = clear  # освобождаем место блока, потом ставим его со сдвигом
        im[y0 + dy:y1 + dy, x0:x1] = box
        Image.fromarray(im).save(f)
    mask = opaque_mask(np.array(Image.open(d / f"{state}_p{i}_aligned.png").convert("RGB")))
    for t in measure_tops(mask, h, i):
        print(f"  {t[0]}: сдвиг {t[2]:+d} px", "OK" if abs(t[2]) <= TOL else "СДВИГ")


def cmd_grade(hp, state):
    """Тёплый песочный камень возрождения: красно-розовые пиксели к песочно-персиковым (мох и золото не трогаем)."""
    h = load_hall(hp)
    for i in range(len(h["parts"])):
        for kind in ("cut", "aligned"):
            f = art_dir(h) / f"{state}_p{i}_{kind}.png"
            im = Image.open(f); rgba = im.mode == "RGBA"
            a = np.array(im.convert("RGBA"))
            hsv = np.array(Image.fromarray(a[..., :3]).convert("HSV")).astype(float)
            hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
            stone = ((hh < 22) | (hh > 238)) & (ss > 50) & (vv > 60)
            if not rgba:
                stone &= ~((a[..., 0] > 230) & (a[..., 2] > 230) & (a[..., 1] < 40))
            hh = np.where(stone, np.where(hh > 238, (hh + 25) % 256, hh + 7), hh)
            ss = np.where(stone, ss * 0.85, ss); vv = np.where(stone, np.minimum(255, vv * 1.05), vv)
            rgb = np.array(Image.fromarray(np.stack([hh, ss, vv], -1).astype(np.uint8), mode="HSV").convert("RGB"))
            Image.fromarray(np.dstack([rgb, a[..., 3]]) if rgba else rgb).save(f)
    print("grade: готово")


def cmd_moss(hp, state):
    """Мох возрождения: от кислотного лайма к сочному зелёному #7FA64A, -20% насыщенности, 3 оттенка пятнами (шумом)."""
    h = load_hall(hp)
    for i in range(len(h["parts"])):
        for kind in ("cut", "aligned"):
            f = art_dir(h) / f"{state}_p{i}_{kind}.png"
            im = Image.open(f); rgba = im.mode == "RGBA"
            a = np.array(im.convert("RGBA"))
            hsv = np.array(Image.fromarray(a[..., :3]).convert("HSV")).astype(float)
            hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
            moss = (hh > 34) & (hh < 62) & (ss > 80) & (vv > 60)
            H, W = hh.shape
            rng = np.random.default_rng(7)
            n = np.array(Image.fromarray((rng.random((H // 64 + 2, W // 64 + 2)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(float) / 255
            shift = 10 + 12 * n  # 3 оттенка: жёлто-зелёный … травяной
            hh = np.where(moss, hh + shift, hh)
            ss = np.where(moss, ss * 0.8, ss); vv = np.where(moss, vv * (0.86 + 0.1 * n), vv)
            rgb = np.array(Image.fromarray(np.stack([hh, ss, vv], -1).clip(0, 255).astype(np.uint8), mode="HSV").convert("RGB"))
            Image.fromarray(np.dstack([rgb, a[..., 3]]) if rgba else rgb).save(f)
    print("moss: готово")


def cmd_coolfar(hp):
    """Даль возрождения: тёплое без огня (золотой диск) приглушить — тепло только от огня."""
    h = load_hall(hp)
    f = art_dir(h) / "far_reborn_fit.png"
    a = np.array(Image.open(f).convert("RGB"))
    hsv = np.array(Image.fromarray(a).convert("HSV")).astype(float)
    hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    warm = ((hh < 40) | (hh > 225)) & (ss > 40) & (vv > 50)
    hsv[..., 1] = np.where(warm, np.maximum(ss * 0.45, 95), ss); hsv[..., 2] = np.where(warm, vv * 0.8, vv)
    hsv[..., 0] = np.where(warm, 135, hh)  # холодный бирюзовый #5C93A2
    out = Image.fromarray(hsv.astype(np.uint8), mode="HSV").convert("RGB")
    out.save(f); out.save(pub_dir(h) / "far_reborn.webp", quality=88, method=6)
    print("coolfar: готово")


def cmd_volume(hp, state, strength="1.0"):
    """Объём лицевых блоков кладки: по найденным швам свет сверху камня, тень книзу, светлое ребро под швом."""
    from PIL import ImageFilter
    h = load_hall(hp); k = float(strength)
    for i, (a0, b0) in enumerate(h["parts"]):
        f = art_dir(h) / f"{state}_p{i}_cut.png"
        a = np.array(Image.open(f).convert("RGBA")).astype(float)
        rgb, al = a[..., :3], a[..., 3]
        L = rgb @ np.array([0.2126, 0.7152, 0.0722])
        Lb = np.array(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(float)
        seam = (L < Lb * 0.72) | (al < 128)
        H, W = L.shape
        ys = np.arange(H)[:, None].repeat(W, 1)
        top = np.maximum.accumulate(np.where(seam, ys, -1), axis=0)
        bot = np.flipud(np.minimum.accumulate(np.flipud(np.where(seam, ys, H)), axis=0))
        hgt = np.clip(bot - top, 1, None); t = (ys - top) / hgt
        region = np.zeros((H, W), bool)
        for so in h["solids"]:
            x0, x1 = max(so["x"], a0) - a0, min(so["x"] + so["w"], b0) - a0
            if x1 > x0:
                region[so["y"] + 38: min(H, so["y"] + so["h"] + (400 if so["kind"] == "floor" else 0)), x0:x1] = True
        hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
        gold = (hsv[..., 0] > 15) & (hsv[..., 0] < 45) & (hsv[..., 1] > 90)
        use = region & ~seam & ~gold & (hgt > 18) & (hgt < 260)
        fac = 1 + k * (0.16 - 0.36 * t)            # верх камня светлее, низ темнее (~30% перепад)
        fac += k * 0.14 * np.exp(-((ys - top) / 5.0) ** 2)  # светлое скруглённое ребро
        fac = np.where(use, fac, 1.0)
        fac = np.array(Image.fromarray(((fac - 0.5) * 200).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(float) / 200 + 0.5
        dark_seam = region & seam & (al > 128)
        fac = np.where(dark_seam, 0.8, fac)
        rgb = (rgb * fac[..., None]).clip(0, 255)
        Image.fromarray(np.dstack([rgb, al]).astype(np.uint8)).save(f)
    print("volume: готово")


if __name__ == "__main__":
    c, *args = sys.argv[1:]
    sys.exit({"markup": cmd_markup, "prompt": cmd_prompt, "fit": cmd_fit, "stitch": cmd_stitch, "far": cmd_far, "nudge": cmd_nudge, "grade": cmd_grade, "moss": cmd_moss, "coolfar": cmd_coolfar, "volume": cmd_volume}[c](*args) or 0)
