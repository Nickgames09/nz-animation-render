#!/usr/bin/env python3
"""Relatorio QA comparativo (Markdown + JSON) das amostras analisadas.

Le manifests dos WAVs + .words.json/.visemes.json/.loudness.json e monta a
tabela de decisao. QA automatico NAO substitui ouvir: sotaque pt-BR,
prosodia e artefatos sao nota manual (checklist no README).
Limiares de alerta: cobertura < 0.85, WER aprox > 0.25, loudness fora de
-14 +/-0.5 LUFS, duracao fora de 15-60s, visemas sem Rhubarb (fallback).
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comum import info_wav  # noqa: E402


def _ler_json(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def coletar(entrada: Path, analise: Path) -> list[dict]:
    linhas = []
    for wav in sorted(entrada.rglob("*.wav")):
        if "_norm" in wav.name or "_16k" in wav.name:
            continue
        manifest = _ler_json(wav.with_suffix(".manifest.json"))
        palavras = _ler_json(analise / f"{wav.stem}.words.json")
        visemas = _ler_json(analise / f"{wav.stem}.visemes.json")
        loud = _ler_json(analise / f"{wav.stem}.loudness.json")
        info = info_wav(wav)
        metricas = palavras.get("metricas", {})
        linha = {
            "amostra": wav.name,
            "engine": manifest.get("engine", "?"),
            "voz": manifest.get("voz", "?"),
            "roteiro": manifest.get("roteiro", wav.name.split("__")[0]),
            "duracao_s": info.get("duracao_s") or manifest.get("duracao_s"),
            "tempo_sintese_s": manifest.get("tempo_sintese_s"),
            "cobertura_palavras": metricas.get("cobertura"),
            "wer_aprox": metricas.get("wer_aprox"),
            "lufs_antes": loud.get("antes", {}).get("lufs"),
            "lufs_depois": loud.get("depois", {}).get("lufs"),
            "viseme_fonte": visemas.get("fonte"),
            "viseme_cues": visemas.get("estatisticas", {}).get("cues"),
            "alertas": [],
        }
        if linha["cobertura_palavras"] is not None and linha["cobertura_palavras"] < 0.85:
            linha["alertas"].append("cobertura baixa (pronuncia?)")
        if linha["wer_aprox"] is not None and linha["wer_aprox"] > 0.25:
            linha["alertas"].append("WER alto")
        if loud and not loud.get("dentro_do_alvo"):
            linha["alertas"].append("loudness fora do alvo")
        if linha["duracao_s"] and not 15 <= linha["duracao_s"] <= 60:
            linha["alertas"].append("duracao fora de 15-60s")
        if linha["viseme_fonte"] == "fallback-amplitude":
            linha["alertas"].append("visema fallback (sem Rhubarb)")
        linhas.append(linha)
    return linhas


def markdown(linhas: list[dict]) -> str:
    cab = ("| Amostra | Engine | Voz | Dur. (s) | Sintese (s) | Cobertura | "
           "WER~ | LUFS antes→depois | Visemas | Alertas |\n"
           "|---|---|---|---:|---:|---:|---:|---|---|---|\n")
    corpo = []
    for l in linhas:
        def fmt(v, casas=2):
            return "—" if v is None else f"{v:.{casas}f}"
        corpo.append(
            f"| {l['amostra']} | {l['engine']} | {l['voz']} | "
            f"{fmt(l['duracao_s'], 1)} | {fmt(l['tempo_sintese_s'], 1)} | "
            f"{fmt(l['cobertura_palavras'])} | {fmt(l['wer_aprox'])} | "
            f"{fmt(l['lufs_antes'], 1)}→{fmt(l['lufs_depois'], 1)} | "
            f"{l['viseme_fonte'] or '—'} ({l['viseme_cues'] or '—'}) | "
            f"{'; '.join(l['alertas']) or 'nenhum'} |")
    return ("# QA pipeline NZ — amostras TTS\n\n" + cab + "\n".join(corpo) +
            "\n\n## Nota manual (ouvir cada amostra, 1-5)\n\n"
            "| Amostra | Sotaque pt-BR | Prosodia/pausas | Numeros e nomes | "
            "Artefatos (cliques/metalico) | Usaria no canal? |\n"
            "|---|---:|---:|---:|---:|---|\n" +
            "\n".join(f"| {l['amostra']} |  |  |  |  |  |" for l in linhas) +
            "\n")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--entrada", required=True)
    ap.add_argument("--analise", required=True)
    ap.add_argument("--out", required=True, help="pasta do relatorio")
    args = ap.parse_args()
    linhas = coletar(Path(args.entrada), Path(args.analise))
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "qa-report.md").write_text(markdown(linhas), encoding="utf-8")
    (out / "qa-report.json").write_text(
        json.dumps(linhas, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK {out / 'qa-report.md'} amostras={len(linhas)}")
    return 0 if linhas else 2


if __name__ == "__main__":
    raise SystemExit(main())
