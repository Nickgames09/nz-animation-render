#!/usr/bin/env python3
"""Sintetiza com Qwen3-TTS 0.6B CustomVoice (Apache-2.0), so no Actions.

- Somente speakers PRESET do CustomVoice. Nada de Base/clonagem de voz real.
- 'Portuguese' upstream nao garante pt-BR: sotaque e item de QA auditivo.
- 0.6B CustomVoice nao tem controle por instrucao (so o 1.7B): nao passar
  instruct. Em CPU de runner pode ser bem lento; job e continue-on-error.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comum import cronometro, escrever_manifest, ler_roteiro, sha256_texto  # noqa: E402

MODELO = "Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice"


def escolher_speaker(modelo, pedido: str) -> str:
    try:
        suportados = list(modelo.get_supported_speakers())
    except Exception:
        return pedido
    for nome in suportados:
        if str(nome).lower() == pedido.lower():
            return str(nome)
    raise ValueError(f"speaker {pedido!r} nao suportado; opcoes: {suportados}")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--speaker", default="Serena")
    ap.add_argument("--out", required=True)
    ap.add_argument("--roteiros", nargs="+", required=True)
    args = ap.parse_args()

    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    modelo = Qwen3TTSModel.from_pretrained(
        MODELO, device_map="cpu", dtype=torch.float32
    )
    speaker = escolher_speaker(modelo, args.speaker)
    print(f"speaker={speaker} idiomas={modelo.get_supported_languages()}")

    for roteiro in (Path(r) for r in args.roteiros):
        texto = ler_roteiro(roteiro)
        tempos: dict = {}
        with cronometro(tempos):
            wavs, taxa = modelo.generate_custom_voice(
                text=texto, language="Portuguese", speaker=speaker
            )
        destino = out / f"{roteiro.stem}__qwen3-{speaker.lower()}.wav"
        sf.write(destino, wavs[0], taxa, subtype="PCM_16")
        escrever_manifest(destino, {
            "engine": "qwen-tts", "modelo": MODELO, "licenca_pesos": "Apache-2.0",
            "voz": speaker, "lang": "Portuguese (pt-BR nao garantido)",
            "roteiro": roteiro.name, "roteiro_sha256": sha256_texto(texto),
            **tempos,
        })
        print(f"OK {destino}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
