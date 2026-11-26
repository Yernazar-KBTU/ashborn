#!/usr/bin/env python3
"""Remove a flat magenta (#FF00FF) or green (#00FF00) background and trim empty edges.

Usage:
  python3 tools/key_out.py in.png out.png [--key magenta|green] [--pad 8] [--no-trim]

Generators are asked for a flat #FF00FF background (magenta is safest for a fiery,
orange-gold hero; use green only for purple or pink subjects). Soft edges are faded
and the key colour is removed from edge pixels (de-spill).
"""
import argparse
from PIL import Image


def key_amount(r, g, b, key):
    if key == "magenta":
        # how much more red+blue than green, and how balanced red/blue are
        return min(r, b) - g
    return g - max(r, b)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--key", choices=["magenta", "green"], default="magenta")
    ap.add_argument("--pad", type=int, default=8)
    ap.add_argument("--no-trim", action="store_true")
    a = ap.parse_args()

    img = Image.open(a.src).convert("RGBA")
    px = img.load()
    w, h = img.size
    hard, soft = 90, 25
    removed = 0
    for y in range(h):
        for x in range(w):
            r, g, b, al = px[x, y]
            k = key_amount(r, g, b, a.key)
            if k > hard:
                px[x, y] = (0, 0, 0, 0)
                removed += 1
            elif k > soft:
                t = 1.0 - (k - soft) / (hard - soft)
                if a.key == "magenta":
                    r2, b2 = min(r, g + 40), min(b, g + 40)
                    px[x, y] = (r2, g, b2, int(al * t))
                else:
                    px[x, y] = (r, max(r, b), b, int(al * t))
    if not a.no_trim:
        bbox = img.getbbox()
        if bbox:
            l, t_, r_, b_ = bbox
            l, t_ = max(0, l - a.pad), max(0, t_ - a.pad)
            r_, b_ = min(w, r_ + a.pad), min(h, b_ + a.pad)
            img = img.crop((l, t_, r_, b_))
    img.save(a.dst)
    print(f"removed {removed} px -> {a.dst} {img.size}")


if __name__ == "__main__":
    main()
