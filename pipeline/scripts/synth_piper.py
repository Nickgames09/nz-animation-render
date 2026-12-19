#!/usr/bin/env python3
"""Sintetiza com Piper chamando a CLI como SUBPROCESSO (engine GPL-3.0).

Nunca importar piper/piper_tts neste codigo: a fronteira de processo e
deliberada (ver AUDITORIA-LICENCAS.md). O nome do modulo mudou entre
versoes (piper -> piper_tts); tentamos os dois.
A voz precisa ja estar baixada em --data-dir (workflow faz o download).
"""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comum import cronometro, escrever_manifest, ler_roteiro, sha256_texto  # noqa: E402


def modulo_piper() -> str:
    for nome in ("piper_tts", "piper"):
        proc = subprocess.run(
            [sys.executable, "-c", f"import {nome}"],
            capture_output=True, text=True,
        )
        if proc.returncode == 0:
            return nome
    raise RuntimeError("piper-tts nao instalado (nem piper_tts, nem piper)")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--voz", default="pt_BR-faber-medium")
    ap.add_argument("--data-dir", required=True, help="pasta da voz .onnx/.json")
    ap.add_argument("--out", required=True)
    ap.add_argument("--roteiros", nargs="+", required=True)
    args = ap.parse_args()

    modulo = modulo_piper()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    for roteiro in (Path(r) for r in args.roteiros):
        texto = ler_roteiro(roteiro)
        destino = out / f"{roteiro.stem}__piper-{args.voz}.wav"
        tempos: dict = {}
        with cronometro(tempos):
            proc = subprocess.run(
                [sys.executable, "-m", modulo, "-m", args.voz,
                 "--data-dir", args.data_dir, "-f", str(destino),
                 "--", texto],
                capture_output=True, text=True,
            )
        if proc.returncode != 0 or not destino.exists():
            print(proc.stdout[-2000:], file=sys.stderr)
            print(proc.stderr[-2000:], file=sys.stderr)
            raise RuntimeError(f"Piper falhou em {roteiro} (rc={proc.returncode})")
        escrever_manifest(destino, {
            "engine": "piper-tts (CLI subprocesso)", "licenca_engine": "GPL-3.0",
            "voz": args.voz, "licenca_dataset_voz": "CC0 (conferir MODEL_CARD)",
            "lang": "pt-BR", "roteiro": roteiro.name,
            "roteiro_sha256": sha256_texto(texto), **tempos,
        })
        print(f"OK {destino}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
