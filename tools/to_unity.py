#!/usr/bin/env python3
"""Перенос ресурсов и данных веб-версии в Unity-проект ~/Desktop/ashborn-unity (Assets/Resources).
webp → png, JSON → формы, которые читает JsonUtility (без вложенных массивов и словарей)."""
import json, shutil
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
U = Path.home() / "Desktop/ashborn-unity/Assets/Resources"
(U / "Data/halls").mkdir(parents=True, exist_ok=True)
n = 0
for p in (ROOT / "public").rglob("*"):
    if not p.is_file() or p.suffix not in (".webp", ".png", ".mp3"): continue
    rel = p.relative_to(ROOT / "public")
    out = U / rel
    if p.suffix == ".webp": out = out.with_suffix(".png")
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists() and out.stat().st_mtime >= p.stat().st_mtime: continue
    if p.suffix == ".webp": Image.open(p).save(out)
    else: shutil.copy(p, out)
    n += 1
for p in (ROOT / "src/data/halls").glob("*.json"):
    if p.name.startswith("far_"): continue
    h = json.loads(p.read_text())
    h["pitsList"] = [{"a": a, "b": b} for a, b in h.pop("pits", [])]
    for k in ("parts",): h.pop(k, None)
    (U / "Data/halls" / p.name).write_text(json.dumps(h, ensure_ascii=False))
for f in ("hero_anims", "enemy_anims", "boss_anims", "fx_anims"):
    fp = ROOT / f"src/data/{f}.json"
    d = json.loads(fp.read_text()) if fp.exists() else {}
    (U / f"Data/{f}.json").write_text(json.dumps({"items": [{"name": k, **v} for k, v in d.items() if "sheet" not in v]}))
dlg = json.loads((ROOT / "src/data/dialogue.json").read_text())
(U / "Data/dialogue.json").write_text(json.dumps({"lines": dlg["lines"]}, ensure_ascii=False))
cs = json.loads((ROOT / "src/data/cutscenes.json").read_text())
(U / "Data/cutscenes.json").write_text(json.dumps({"items": [{"id": k, **v} for k, v in cs.items()]}, ensure_ascii=False))
(U / "Data/movement.json").write_text((ROOT / "src/data/movement.json").read_text())
print(n, "файлов ресурсов скопировано")
