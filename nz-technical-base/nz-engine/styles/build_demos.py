"""Gera catalog.json, presets/catalogo-3d.json e demos (PNG + MP4 curto).

Uso: python3 build_demos.py   (a partir de nz-engine/styles/)
Determinístico: mesmos arquivos a cada execução.
"""
import json, subprocess
from pathlib import Path
from nzstyles.catalog import build_catalog, taxonomy
from nzstyles.render_demo import PACKS, contact_sheet

ROOT = Path(__file__).resolve().parent
FPS, DUR = 30, 2.4


def main():
    catalog = build_catalog()
    (ROOT / "catalog.json").write_text(
        json.dumps({"schema": "nz-style-catalog/1",
                    "count": len(catalog), "styles": catalog},
                   ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (ROOT / "presets" / "catalogo-3d.json").write_text(
        json.dumps({"schema": "nz-style-taxonomy/1", **taxonomy(),
                    "catalog_file": "../catalog.json"},
                   ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    demos = ROOT / "demos"
    demos.mkdir(exist_ok=True)
    for pid, fn in PACKS.items():
        fn(0.9).save(demos / f"{pid}.png")
        proc = subprocess.Popen(
            ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo",
             "-pix_fmt", "rgb24", "-s", "540x960", "-r", str(FPS),
             "-i", "-", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-crf", "20", str(demos / f"{pid}.mp4")],
            stdin=subprocess.PIPE)
        for i in range(int(FPS * DUR)):
            proc.stdin.write(fn(i / FPS).tobytes())
        proc.stdin.close()
        if proc.wait() != 0:
            raise RuntimeError(f"ffmpeg falhou em {pid}")
        print(pid, "png+mp4 ok")
    contact_sheet().save(demos / "contact-sheet.png")
    print(f"catálogo: {len(catalog)} estilos; contact-sheet ok")


if __name__ == "__main__":
    main()
