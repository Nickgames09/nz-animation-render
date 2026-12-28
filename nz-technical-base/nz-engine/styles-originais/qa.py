#!/usr/bin/env python3
"""QA dos estilos originais NZ + contrato de artefato (lição Actions).

Gera manifest.json (arquivos+hashes+ferramenta) e qa.json (asserções
nomeadas pass/fail). Sem manifesto = inconclusivo; dummy/smoke nunca
conta como QA aprovado. Mede razão de frames estáticos das demos.
"""
import hashlib, json, pathlib, subprocess, sys
import numpy as np
from estilos import catalogo
from primitivas import static_frame_ratio, PLANOS_NZ

HERE = pathlib.Path(__file__).parent
BANNED = ["minecraft", "roblox", "disney", "pixar", "ghibli", "pokemon",
          "naruto", "marvel", "lego", "kurzgesagt", "fortnite"]
CHECKS = []

def check(name, ok, detail=""):
    CHECKS.append({"assert": name, "pass": bool(ok), "detail": str(detail)})
    return ok

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()

def demo_static_ratio(mp4):
    """Decodifica miniaturas 54x96 e mede frames praticamente idênticos."""
    out = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(mp4), "-vf", "scale=54:96",
         "-f", "rawvideo", "-pix_fmt", "gray", "-"],
        capture_output=True, check=True).stdout
    n = len(out)//(54*96)
    frames = [np.frombuffer(out[i*54*96:(i+1)*54*96], dtype=np.uint8)
              .reshape(96, 54) for i in range(n)]
    return static_frame_ratio(frames), n

def main():
    cat = catalogo()
    on_disk = json.loads((HERE / "catalogo.json").read_text(encoding="utf-8"))
    check("catalogo.json atualizado", on_disk == cat)
    check(">=12 estilos originais", cat["count"] >= 12, cat["count"])
    ids = [s["id"] for s in cat["styles"]]
    check("ids únicos", len(set(ids)) == len(ids))
    required = ["assinatura_nz", "paleta", "camera", "luz", "textura",
                "movimento", "temas_uso", "evitar", "qa_anti_simples",
                "primitivas_acoes_2026_12_19"]
    for s in cat["styles"]:
        check(f"{s['id']} campos completos", all(s[f] for f in required))
        check(f"{s['id']} paleta hex >=4",
              len(s["paleta"]) >= 4 and all(c.startswith("#") and len(c) == 7 for c in s["paleta"]))
        blob = json.dumps(s, ensure_ascii=False).lower()
        check(f"{s['id']} sem marcas de terceiros", not any(b in blob for b in BANNED))
    for sid, needle in [("NZ-O05", "stroke_reveal"), ("NZ-O06", "stroke_reveal"),
                        ("NZ-O06", "morph"), ("NZ-O07", "diagram_build"),
                        ("NZ-O02", "morph de luz"), ("NZ-O10", "morph")]:
        s = next(x for x in cat["styles"] if x["id"] == sid)
        check(f"{sid} primitiva {needle}",
              any(needle in p for p in s["primitivas_acoes_2026_12_19"]))
    check("biblioteca de planos original NZ >=6", len(PLANOS_NZ) >= 6, len(PLANOS_NZ))
    demos = [s for s in cat["styles"] if s["demo_renderizada"]]
    check(">=4 demos renderizadas", len(demos) >= 4, len(demos))
    artifacts = []
    for s in demos:
        mp4 = HERE / "demos" / f"{s['id']}-{s['slug']}.mp4"
        png = HERE / "demos" / f"{s['id']}-{s['slug']}.png"
        check(f"{s['id']} demo mp4+png existem",
              mp4.exists() and mp4.stat().st_size > 50_000
              and png.exists() and png.stat().st_size > 20_000)
        probe = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "v:0",
             "-show_entries", "stream=width,height,nb_frames",
             "-show_entries", "format=duration", "-of", "json", str(mp4)],
            capture_output=True, text=True, check=True)
        info = json.loads(probe.stdout); st = info["streams"][0]
        check(f"{s['id']} vertical 540x960", (st["width"], st["height"]) == (540, 960), st)
        check(f"{s['id']} frames/duração",
              int(st["nb_frames"]) >= 85 and 2.8 <= float(info["format"]["duration"]) <= 3.2,
              f"{st['nb_frames']}f {info['format']['duration']}s")
        ratio, n = demo_static_ratio(mp4)
        check(f"{s['id']} anti-dummy: frames estáticos <=0,25",
              ratio <= 0.25, f"ratio={ratio:.3f} em {n} frames")
        artifacts += [mp4, png]
    for extra in ["contact-sheet.png", "primitivas-acoes-proof.png"]:
        p = HERE / "demos" / extra
        check(f"{extra} presente", p.exists() and p.stat().st_size > 50_000)
        artifacts.append(p)
    artifacts += [HERE / "catalogo.json", HERE / "README.md",
                  HERE / "estilos.py", HERE / "primitivas.py",
                  HERE / "render_demos.py", HERE / "render_primitivas.py"]
    manifest = {
        "schema": "nz-artifact-manifest/1",
        "ferramenta": "nz-engine/styles-originais (código próprio PIL+numpy+ffmpeg)",
        "seed": 42, "formato_demos": "540x960 vertical, 3s, 30fps, mudo (prova de movimento)",
        "licoes_incorporadas": "docs/LICOES-ACTIONS-2026-12-19.md",
        "arquivos": [{"path": str(p.relative_to(HERE)), "bytes": p.stat().st_size,
                      "sha256": sha(p)} for p in artifacts],
    }
    (HERE / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    ok = all(c["pass"] for c in CHECKS)
    (HERE / "qa.json").write_text(json.dumps(
        {"schema": "nz-qa/1", "pass": ok, "checks": CHECKS},
        ensure_ascii=False, indent=2), encoding="utf-8")
    failed = [c for c in CHECKS if not c["pass"]]
    print(f"QA {'OK' if ok else 'FALHOU'}: {len(CHECKS)-len(failed)}/{len(CHECKS)} "
          f"asserções; {cat['count']} estilos, {len(demos)} demos anti-dummy "
          f"validadas; manifest.json + qa.json gerados.")
    for c in failed: print(" FAIL:", c)
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main())
