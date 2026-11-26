#!/usr/bin/env python3
"""Список готовых ассетов → src/data/manifest.json (игра грузит только то, что уже есть)."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
pub = ROOT / "public"
files = sorted(str(p.relative_to(pub)) for p in pub.rglob("*") if p.is_file() and p.suffix in (".webp", ".png", ".json", ".mp3"))
(ROOT / "src/data/manifest.json").write_text(json.dumps(files, indent=0))
print(len(files), "файлов")
