#!/usr/bin/env python3
"""
Genera las láminas del Cosmos 3D (cosmos.html).

Junta las carátulas del Motion Vault en un atlas WebP por categoría, para que el
mundo 3D cargue una sola imagen por barco y no cientos de JPG. Vuelve a
ejecutarlo cuando cambie data/vault-components.json o alguna carátula.

    pip install pillow
    python3 scripts/build_cosmos_atlas.py
"""

import json
import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/assets/cosmos"
CELL_W, CELL_H = 288, 180


def main():
    components = json.loads((ROOT / "data/vault-components.json").read_text("utf-8"))
    groups = {}
    for comp in components:
        groups.setdefault(comp["category"], []).append(comp)

    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {"cell": [CELL_W, CELL_H], "groups": {}}
    for category, comps in groups.items():
        cols = max(1, math.ceil(math.sqrt(len(comps))))
        rows = math.ceil(len(comps) / cols)
        atlas = Image.new("RGB", (cols * CELL_W, rows * CELL_H), "#1b1838")
        for i, comp in enumerate(comps):
            poster = ROOT / comp["poster"]
            if not poster.exists():
                print(f"  sin carátula: {comp['id']}")
                continue
            with Image.open(poster) as im:
                cell = im.convert("RGB").resize((CELL_W, CELL_H), Image.LANCZOS)
            atlas.paste(cell, ((i % cols) * CELL_W, (i // cols) * CELL_H))
        atlas.save(OUT / f"{category}.webp", quality=78, method=6)
        manifest["groups"][category] = {
            "src": f"public/assets/cosmos/{category}.webp",
            "cols": cols,
            "rows": rows,
            "ids": [c["id"] for c in comps],
        }
        print(f"{category}: {len(comps)}")

    (ROOT / "data/cosmos-atlas.json").write_text(
        json.dumps(manifest, ensure_ascii=False, separators=(",", ":")), "utf-8"
    )


if __name__ == "__main__":
    main()
