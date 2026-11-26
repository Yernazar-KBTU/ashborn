#!/usr/bin/env python3
"""Очередь генераций Codex (строго по одной) с возобновлением: готовое пропускается.
  python3 tools/art_queue.py art/queue.json      → лог art/queue.log, итоги подгонки в art/queue_report.md
Типы задач: hall (полный рецепт урока d03), far (общая даль зоны + тёплый двойник), image (один кадр/лист)."""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOG = ROOT / "art/queue.log"
REPORT = ROOT / "art/queue_report.md"


def log(msg):
    print(msg, flush=True)
    with LOG.open("a") as f: f.write(msg + "\n")


def gen(out, prompt_text, refs):
    out = Path(out)
    if out.exists() and out.stat().st_size > 0:
        return True
    pf = out.with_suffix(".prompt.txt"); pf.write_text(prompt_text)
    r = subprocess.run([str(ROOT / "tools/gen.sh"), str(out), str(pf), *map(str, refs)], cwd=ROOT, capture_output=True, text=True)
    ok = out.exists() and out.stat().st_size > 0
    log(f"  gen {out.relative_to(ROOT)}: {'OK' if ok else 'FAIL ' + r.stdout[-300:]}")
    return ok


def hp(*a):
    return subprocess.run(["python3", str(ROOT / "tools/hall.py"), *map(str, a)], cwd=ROOT, capture_output=True, text=True)


def prompt(hj, i, state):
    return hp("prompt", hj, i, state).stdout


def hall_job(j):
    hid = j["id"]; hj = ROOT / f"src/data/halls/{hid}.json"; h = json.loads(hj.read_text())
    d = ROOT / f"art/halls/{hid}"; d.mkdir(parents=True, exist_ok=True)
    if all((d / f"reborn_p{i}_raw.png").exists() for i in range(len(h["parts"]))) and (ROOT / f"public/assets/halls/{hid}/reborn.webp").exists() \
            and (d / "stitched_parts.txt").exists() and (d / "stitched_parts.txt").read_text() == str(len(h["parts"])):
        log(f"skip hall {hid}"); return
    log(f"hall {hid}")
    hp("markup", hj)
    style = ROOT / ("art/concepts/tone/temple_dark.png" if h["zone"] == "temple" else "concepts/approved/style_main.png")
    first_style = ROOT / ("art/halls/r1/ash_p0_aligned.png")
    notes = []
    for i in range(len(h["parts"])):
        prev = d / f"ash_p{i - 1}_aligned.png" if i > 0 else first_style
        for attempt in (0, 1):
            raw = d / f"ash_p{i}_raw{'' if attempt == 0 else '_b'}.png"
            if not gen(raw, prompt(hj, i, "ash"), [d / f"markup_p{i}.png", prev, style]): continue
            r = hp("fit", hj, i, raw, "ash")
            if r.returncode == 0: break
            if attempt == 1: notes.append(f"{hid} ash p{i}: подгонка вне ±3 px\n{r.stdout}")
    for i in range(len(h["parts"])):
        raw = d / f"reborn_p{i}_raw.png"
        if gen(raw, prompt(hj, i, "reborn"), [d / f"ash_p{i}_aligned.png", ROOT / "concepts/approved/style_rebirth_wave.png"]):
            r = hp("fit", hj, i, raw, "reborn")
            if r.returncode != 0: notes.append(f"{hid} reborn p{i} (трава выше камня — норма):\n{r.stdout}")
    hp("grade", hj, "reborn"); hp("moss", hj, "reborn")
    hp("stitch", hj, "ash"); hp("stitch", hj, "reborn")
    (d / "stitched_parts.txt").write_text(str(len(h["parts"])))
    with REPORT.open("a") as f:
        f.write(f"\n## {hid}\n" + ("\n".join(notes) if notes else "все опоры в пределах ±3 px") + "\n")
    log(f"hall {hid}: готово")


def far_job(j):
    name = j["name"]; fid = f"far_{name}"
    hj = ROOT / f"src/data/halls/{fid}.json"
    if not hj.exists():
        hj.write_text(json.dumps({"id": fid, "width": j.get("width", 3840), "height": 1080, "farParallax": 0.3, "parts": [], "solids": []}))
    if (ROOT / f"public/assets/halls/{fid}/far_reborn.webp").exists():
        log(f"skip far {name}"); return
    log(f"far {name}")
    d = ROOT / f"art/halls/{fid}"; d.mkdir(parents=True, exist_ok=True)
    style = [ROOT / "concepts/approved/style_main.png", ROOT / ("art/concepts/tone/temple_dark.png" if j.get("temple") else "art/concepts/tone/tone_deep.png")]
    base = (ROOT / "art/halls/r1/far_ash.prompt.txt").read_text()
    a0 = base.index("Content, left to right"); a1 = base.index("Tone:")
    ptxt = base[:a0] + "Content, left to right, all close behind the path in soft haze (no sky, no far horizon, no landscape): " + j["content"] + "\n" + base[a1:]
    if j.get("temple"):
        ptxt = ptxt.replace('zone "Ash Ruins"', 'zone "Temple of the Eclipse"').replace("dark saturated blue-indigo shadow", "dark saturated violet-indigo shadow")
    if gen(d / "far_ash_raw.png", ptxt, style):
        hp("far", hj, d / "far_ash_raw.png", "ash")
        twin = (ROOT / "art/halls/r1/far_reborn.prompt.txt").read_text()
        if gen(d / "far_reborn_raw.png", twin, [d / "far_ash_raw.png", ROOT / "concepts/approved/style_rebirth_wave.png"]):
            hp("far", hj, d / "far_reborn_raw.png", "reborn"); hp("coolfar", hj)
    log(f"far {name}: готово")


def image_job(j):
    out = ROOT / j["out"]
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists(): log(f"skip {j['out']}"); return
    log(f"image {j['out']}")
    gen(out, j["prompt"], [ROOT / r for r in j.get("refs", [])])


def main():
    q = json.loads((ROOT / sys.argv[1]).read_text())
    for j in q:
        try:
            {"hall": hall_job, "far": far_job, "image": image_job}[j["type"]](j)
        except Exception as e:  # одна сломанная задача не останавливает очередь
            log(f"ERROR {j}: {e}")
    log("QUEUE_DONE")


if __name__ == "__main__":
    main()
