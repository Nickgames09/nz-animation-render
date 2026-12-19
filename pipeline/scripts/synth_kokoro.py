#!/usr/bin/env python3
"""Sintetiza os roteiros com Kokoro-82M via kokoro-onnx (so no Actions).

Vozes pt-BR: pf_dora (F), pm_alex (M), pm_santa (M) - nota D upstream,
por isso o teste. G2P pt-BR depende de espeak-ng instalado no runner.
Uso:
  python scripts/synth_kokoro.py --model .cache-models/kokoro/kokoro-v1.0.onnx \
      --voices .cache-models/kokoro/voices-v1.0.bin --out out/kokoro \
      --voz pf_dora --roteiros roteiros/lumi.txt roteiros/curiosidade.txt
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comum import cronometro, escrever_manifest, ler_roteiro, sha256_texto  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--model", required=True)
    ap.add_argument("--voices", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--voz", default="pf_dora",
                    choices=["pf_dora", "pm_alex", "pm_santa"])
    ap.add_argument("--voz-extra-lumi", default="pm_alex",
                    help="segunda voz so no roteiro lumi ('' desliga)")
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--roteiros", nargs="+", required=True)
    args = ap.parse_args()

    from kokoro_onnx import Kokoro  # import tardio: so existe no runner
    import soundfile as sf

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    kokoro = Kokoro(args.model, args.voices)

    trabalhos: list[tuple[Path, str]] = []
    for roteiro in args.roteiros:
        trabalhos.append((Path(roteiro), args.voz))
        if Path(roteiro).stem == "lumi" and args.voz_extra_lumi:
            trabalhos.append((Path(roteiro), args.voz_extra_lumi))

    for roteiro, voz in trabalhos:
        texto = ler_roteiro(roteiro)
        tempos: dict = {}
        with cronometro(tempos):
            amostras, taxa = kokoro.create(
                texto, voice=voz, speed=args.speed, lang="pt-br"
            )
        destino = out / f"{roteiro.stem}__kokoro-{voz}.wav"
        sf.write(destino, amostras, taxa, subtype="PCM_16")
        escrever_manifest(destino, {
            "engine": "kokoro-onnx", "modelo": "Kokoro-82M v1.0 (ONNX)",
            "licenca_pesos": "Apache-2.0", "voz": voz, "lang": "pt-br",
            "speed": args.speed, "roteiro": roteiro.name,
            "roteiro_sha256": sha256_texto(texto), **tempos,
        })
        print(f"OK {destino}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
