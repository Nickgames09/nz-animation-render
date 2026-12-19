#!/usr/bin/env python3
"""Para cada WAV de amostra: loudness -14 LUFS, word timestamps + ASS,
visemas. Convencao de nome: <roteiro>__<engine>-<voz>.wav, roteiro em
roteiros/<roteiro>.txt. Falha de uma amostra nao derruba as outras;
o resumo sai em <out>/analise-resumo.json e o exit code reflete falhas.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).parent
KEYWORDS = {"lumi": ["Lumi", "ABRE", "TRANCA"],
            "curiosidade": ["três", "corações", "azul"]}


def rodar(comando: list[str]) -> None:
    print("+", " ".join(comando), flush=True)
    proc = subprocess.run(comando, capture_output=True, text=True)
    print(proc.stdout.strip())
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr[-1200:])


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--entrada", required=True, help="pasta com os WAVs (recursivo)")
    ap.add_argument("--roteiros", default="roteiros")
    ap.add_argument("--out", required=True)
    ap.add_argument("--rhubarb", default="")
    ap.add_argument("--whisper-modelo", default="small")
    args = ap.parse_args()

    wavs = sorted(p for p in Path(args.entrada).rglob("*.wav")
                  if "_norm" not in p.name and "_16k" not in p.name)
    if not wavs:
        print("nenhuma amostra WAV encontrada", file=sys.stderr)
        return 2
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    resumo = []
    for wav in wavs:
        roteiro_nome = wav.name.split("__")[0]
        roteiro = Path(args.roteiros) / f"{roteiro_nome}.txt"
        prefixo = out / wav.stem
        item = {"amostra": wav.name, "roteiro": roteiro_nome, "erros": []}
        mono16k = Path(str(prefixo) + "_16k.wav")
        etapas = [
            ("loudness", [sys.executable, str(AQUI / "loudness.py"),
                          "--audio", str(wav), "--out-prefix", str(prefixo)]),
            ("converter16k", ["ffmpeg", "-hide_banner", "-nostdin", "-y",
                              "-i", str(wav), "-ac", "1", "-ar", "16000",
                              "-c:a", "pcm_s16le", str(mono16k)]),
            ("align", [sys.executable, str(AQUI / "align_faster_whisper.py"),
                       "--audio", str(mono16k), "--roteiro", str(roteiro),
                       "--out-prefix", str(prefixo),
                       "--modelo", args.whisper_modelo]
             + sum((["--keyword", k]
                    for k in KEYWORDS.get(roteiro_nome, [])), [])),
            ("visemes", [sys.executable, str(AQUI / "visemes.py"),
                         "--audio", str(mono16k), "--roteiro", str(roteiro),
                         "--rhubarb", args.rhubarb,
                         "--out-prefix", str(prefixo)]),
        ]
        for nome, comando in etapas:
            try:
                rodar(comando)
            except Exception as exc:
                item["erros"].append(f"{nome}: {exc}")
                print(f"ERRO {wav.name} {nome}: {exc}", file=sys.stderr)
        resumo.append(item)
    (out / "analise-resumo.json").write_text(
        json.dumps(resumo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    falhas = sum(1 for i in resumo if i["erros"])
    print(f"amostras={len(resumo)} com_erro={falhas}")
    return 1 if falhas == len(resumo) else 0


if __name__ == "__main__":
    raise SystemExit(main())
