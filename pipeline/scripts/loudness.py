#!/usr/bin/env python3
"""Mede loudness (EBU R128 via ffmpeg loudnorm) e gera versao -14 LUFS.

Padrao NZ: -14 LUFS integrado, true peak <= -1 dBTP. Dois passes:
1) mede com loudnorm=print_format=json; 2) aplica com measured_* (linear
quando possivel). FFmpeg e subprocesso; nenhum binario e redistribuido.
Saida: <prefixo>_norm.wav + <prefixo>.loudness.json (antes/depois).
"""
from __future__ import annotations

import argparse
import json
import math
import re
import subprocess
import sys
from pathlib import Path

ALVO_I, ALVO_TP, ALVO_LRA = -14.0, -1.0, 11.0


def _ffmpeg(args: list[str]) -> subprocess.CompletedProcess:
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *args],
                          capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg falhou: {proc.stderr[-1500:]}")
    return proc


def medir(audio: str) -> dict:
    proc = _ffmpeg(["-i", audio, "-vn", "-af",
                    f"loudnorm=I={ALVO_I}:TP={ALVO_TP}:LRA={ALVO_LRA}"
                    ":print_format=json", "-f", "null", "-"])
    blocos = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", proc.stderr, re.S)
    if not blocos:
        raise RuntimeError("loudnorm nao retornou JSON de medicao")
    bruto = json.loads(blocos[-1])
    return {k: float(v) for k, v in bruto.items()
            if k != "normalization_type"}


def validar_medicao(antes):
    if not all(math.isfinite(antes[k]) for k in ("input_i","input_tp","input_lra","input_thresh","target_offset")):
        raise ValueError("Áudio silencioso ou sem medição válida. Forneça uma mixagem audível e sincronizada com --mix no finalizador.")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--out-prefix", required=True)
    args = ap.parse_args()

    prefixo = Path(args.out_prefix)
    prefixo.parent.mkdir(parents=True, exist_ok=True)
    antes = medir(args.audio)
    try:
        validar_medicao(antes)
    except ValueError as erro:
        ap.error(str(erro))
    filtro = (
        f"loudnorm=I={ALVO_I}:TP={ALVO_TP}:LRA={ALVO_LRA}"
        f":measured_I={antes['input_i']}:measured_TP={antes['input_tp']}"
        f":measured_LRA={antes['input_lra']}"
        f":measured_thresh={antes['input_thresh']}"
        f":offset={antes['target_offset']}:linear=true"
    )
    normalizado = Path(str(prefixo) + "_norm.wav")
    _ffmpeg(["-y", "-i", args.audio, "-vn", "-af", filtro,
             "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
             str(normalizado)])
    depois = medir(str(normalizado))
    relatorio = {
        "audio": Path(args.audio).name, "alvo_lufs": ALVO_I,
        "alvo_true_peak_dbtp": ALVO_TP,
        "antes": {"lufs": antes["input_i"], "true_peak": antes["input_tp"],
                  "lra": antes["input_lra"]},
        "depois": {"lufs": depois["input_i"], "true_peak": depois["input_tp"],
                   "lra": depois["input_lra"]},
        "dentro_do_alvo": abs(depois["input_i"] - ALVO_I) <= 0.5
        and depois["input_tp"] <= ALVO_TP + 0.1,
    }
    Path(str(prefixo) + ".loudness.json").write_text(
        json.dumps(relatorio, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8")
    print(f"OK {normalizado} {antes['input_i']:.1f} -> "
          f"{depois['input_i']:.1f} LUFS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
