#!/usr/bin/env python3
"""Visemas A-H/X: Rhubarb (phonetic, pt) + fallback proprio por amplitude.

Rhubarb e chamado como subprocesso; a pasta res/ precisa ficar ao lado do
binario. Se o Rhubarb falhar/nao existir, gera fallback por amplitude
(X/A/B/C/D pela energia RMS em janelas de 40ms) para o teste nao travar -
fallback NAO substitui visema fonetico, e so rede de seguranca.
Saida: <prefixo>.visemes.json (cues normalizadas) + estatisticas.
"""
from __future__ import annotations

import argparse
import json
import math
import struct
import subprocess
import sys
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comum import ler_roteiro  # noqa: E402

FORMAS = set("ABCDEFGHX")


def rodar_rhubarb(binario: str, audio: str, roteiro: str,
                  saida_json: Path) -> list[dict]:
    bruto = saida_json.with_suffix(".rhubarb.json")
    proc = subprocess.run(
        [binario, "-r", "phonetic", "-f", "json", "--extendedShapes", "GHX",
         "-d", roteiro, "-o", str(bruto), audio],
        capture_output=True, text=True,
    )
    if proc.returncode != 0 or not bruto.exists():
        raise RuntimeError(
            f"rhubarb rc={proc.returncode}: {proc.stderr[-1000:]}")
    dados = json.loads(bruto.read_text(encoding="utf-8"))
    cues = []
    for cue in dados.get("mouthCues", []):
        forma = str(cue.get("value", "X")).upper()
        cues.append({
            "start": round(float(cue["start"]), 3),
            "end": round(float(cue["end"]), 3),
            "forma": forma if forma in FORMAS else "X",
        })
    if not cues:
        raise RuntimeError("rhubarb nao gerou cues")
    return cues


def fallback_amplitude(audio: str, janela_s: float = 0.04) -> list[dict]:
    with wave.open(audio, "rb") as wav:
        canais, largura, taxa = (wav.getnchannels(), wav.getsampwidth(),
                                 wav.getframerate())
        bruto = wav.readframes(wav.getnframes())
    if largura != 2:
        raise ValueError("fallback exige WAV PCM16 (converta com ffmpeg)")
    amostras = struct.unpack(f"<{len(bruto) // 2}h", bruto)
    if canais > 1:
        amostras = amostras[::canais]
    passo = max(int(taxa * janela_s), 1)
    niveis = []
    for i in range(0, len(amostras), passo):
        bloco = amostras[i:i + passo]
        rms = math.sqrt(sum(s * s for s in bloco) / max(len(bloco), 1)) / 32768
        niveis.append(rms)
    pico = max(niveis, default=0.0) or 1.0
    cues: list[dict] = []
    for i, nivel in enumerate(niveis):
        rel = nivel / pico
        forma = ("X" if rel < 0.04 else "A" if rel < 0.12 else
                 "B" if rel < 0.30 else "C" if rel < 0.55 else "D")
        inicio, fim = round(i * janela_s, 3), round((i + 1) * janela_s, 3)
        if cues and cues[-1]["forma"] == forma:
            cues[-1]["end"] = fim
        else:
            cues.append({"start": inicio, "end": fim, "forma": forma})
    return cues


def estatisticas(cues: list[dict]) -> dict:
    duracao = cues[-1]["end"] if cues else 0.0
    contagem: dict[str, int] = {}
    for cue in cues:
        contagem[cue["forma"]] = contagem.get(cue["forma"], 0) + 1
    return {
        "cues": len(cues), "duracao_coberta_s": duracao,
        "cues_por_s": round(len(cues) / duracao, 2) if duracao else 0,
        "formas": dict(sorted(contagem.items())),
    }


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--audio", required=True, help="WAV PCM16 mono 16kHz")
    ap.add_argument("--roteiro", required=True)
    ap.add_argument("--rhubarb", default="", help="caminho do binario (opcional)")
    ap.add_argument("--out-prefix", required=True)
    args = ap.parse_args()

    ler_roteiro(args.roteiro)  # valida que existe/nao esta vazio
    prefixo = Path(args.out_prefix)
    prefixo.parent.mkdir(parents=True, exist_ok=True)
    fonte, erro = "rhubarb-phonetic", None
    try:
        if not args.rhubarb:
            raise RuntimeError("binario rhubarb nao informado")
        cues = rodar_rhubarb(args.rhubarb, args.audio, args.roteiro, prefixo)
    except Exception as exc:  # fallback documentado, nunca silencioso
        fonte, erro = "fallback-amplitude", str(exc)
        cues = fallback_amplitude(args.audio)
    destino = Path(str(prefixo) + ".visemes.json")
    destino.write_text(json.dumps({
        "audio": Path(args.audio).name, "fonte": fonte, "erro_rhubarb": erro,
        "estatisticas": estatisticas(cues), "cues": cues,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK {destino} fonte={fonte} cues={len(cues)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
