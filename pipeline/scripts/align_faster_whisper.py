#!/usr/bin/env python3
"""Word timestamps com faster-whisper alinhados ao roteiro CONHECIDO.

A transcricao serve so para timing: o texto final da legenda e o roteiro.
Palavras nao reconhecidas recebem tempo interpolado entre vizinhas e sao
marcadas com "interpolado": true. Saidas: .words.json e .ass (legenda limpa
NZ: bold branco, contorno fino, SEM caixa/sombra, 2-5 palavras, terco
inferior, palavra-chave amarela opcional).
"""
from __future__ import annotations

import argparse
import difflib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comum import ler_roteiro, normalizar_token, tokens  # noqa: E402


def levenshtein(a: list[str], b: list[str]) -> int:
    anterior = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        atual = [i]
        for j, y in enumerate(b, 1):
            atual.append(min(anterior[j] + 1, atual[j - 1] + 1,
                             anterior[j - 1] + (x != y)))
        anterior = atual
    return anterior[-1]


def alinhar(roteiro: str, ouvidas: list[dict]) -> tuple[list[dict], dict]:
    """ouvidas: [{word,start,end,probability}]. Retorna palavras do roteiro
    com tempos + metricas (cobertura, WER aproximado)."""
    originais = roteiro.split()
    conhecidos = [normalizar_token(p) for p in originais]
    ouvidos = [normalizar_token(o["word"]) for o in ouvidas]
    tempos: list[dict | None] = [None] * len(originais)

    matcher = difflib.SequenceMatcher(a=conhecidos, b=ouvidos, autojunk=False)
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                o = ouvidas[j1 + k]
                tempos[i1 + k] = {"start": o["start"], "end": o["end"],
                                  "prob": o.get("probability"),
                                  "interpolado": False}
        elif tag == "replace" and (i2 - i1) == (j2 - j1):
            # substituicao 1:1 (ex.: nome proprio ouvido errado): usa o tempo
            for k in range(i2 - i1):
                o = ouvidas[j1 + k]
                tempos[i1 + k] = {"start": o["start"], "end": o["end"],
                                  "prob": o.get("probability"),
                                  "interpolado": False, "substituido": True}

    duracao = max((o["end"] for o in ouvidas), default=0.0)
    # interpola buracos entre vizinhos conhecidos (ou bordas)
    idx = 0
    while idx < len(tempos):
        if tempos[idx] is not None:
            idx += 1
            continue
        fim = idx
        while fim < len(tempos) and tempos[fim] is None:
            fim += 1
        t0 = tempos[idx - 1]["end"] if idx > 0 else 0.0
        t1 = tempos[fim]["start"] if fim < len(tempos) else max(duracao, t0)
        passo = max(t1 - t0, 0.0) / max(fim - idx, 1)
        for k in range(idx, fim):
            tempos[k] = {"start": round(t0 + passo * (k - idx), 3),
                         "end": round(t0 + passo * (k - idx + 1), 3),
                         "prob": None, "interpolado": True}
        idx = fim

    palavras = [{"word": p, **t} for p, t in zip(originais, tempos)]
    reconhecidas = sum(1 for p in palavras if not p["interpolado"])
    metricas = {
        "palavras_roteiro": len(originais),
        "palavras_ouvidas": len(ouvidas),
        "cobertura": round(reconhecidas / len(originais), 3) if originais else 0,
        "wer_aprox": round(
            levenshtein([t for t in conhecidos if t],
                        [t for t in ouvidos if t]) / max(len(originais), 1), 3),
        "transcricao": " ".join(o["word"].strip() for o in ouvidas),
    }
    return palavras, metricas


def _ass_tempo(segundos: float) -> str:
    segundos = max(segundos, 0.0)
    h, resto = divmod(segundos, 3600)
    m, s = divmod(resto, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def gerar_ass(palavras: list[dict], keywords: set[str],
              max_palavras: int = 4) -> str:
    cabecalho = (
        "[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, "
        "OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, "
        "ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding\n"
        # BorderStyle=1 + Shadow=0: texto limpo, sem caixa atras (regra NZ)
        "Style: NZ,Arial,64,&H00FFFFFF,&H00FFFFFF,&H00101010,&H00000000,"
        "-1,0,0,0,100,100,0,0,1,2,0,2,60,60,420,1\n\n"
        "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, "
        "MarginV, Effect, Text\n"
    )
    linhas = []
    for i in range(0, len(palavras), max_palavras):
        grupo = palavras[i:i + max_palavras]
        partes = []
        for p in grupo:
            if normalizar_token(p["word"]) in keywords:
                partes.append(r"{\c&H0000FFFF&}" + p["word"] + r"{\c&H00FFFFFF&}")
            else:
                partes.append(p["word"])
        linhas.append(
            f"Dialogue: 0,{_ass_tempo(grupo[0]['start'])},"
            f"{_ass_tempo(grupo[-1]['end'])},NZ,,0,0,0,,{' '.join(partes)}"
        )
    return cabecalho + "\n".join(linhas) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--roteiro", required=True)
    ap.add_argument("--out-prefix", required=True,
                    help="gera <prefixo>.words.json e <prefixo>.ass")
    ap.add_argument("--modelo", default="small",
                    choices=["tiny", "base", "small", "medium", "large-v3"])
    ap.add_argument("--keyword", action="append", default=[],
                    help="palavra-chave amarela na legenda (repetivel)")
    args = ap.parse_args()

    from faster_whisper import WhisperModel

    roteiro = ler_roteiro(args.roteiro)
    modelo = WhisperModel(args.modelo, device="cpu", compute_type="int8")
    segmentos, info = modelo.transcribe(
        args.audio, language="pt", word_timestamps=True, beam_size=5,
        vad_filter=False, condition_on_previous_text=False,
        initial_prompt="Lumi, NZ animações.",
    )
    ouvidas = [
        {"word": w.word, "start": round(w.start, 3), "end": round(w.end, 3),
         "probability": round(w.probability, 3)}
        for seg in segmentos for w in (seg.words or [])
    ]
    palavras, metricas = alinhar(roteiro, ouvidas)
    prefixo = Path(args.out_prefix)
    prefixo.parent.mkdir(parents=True, exist_ok=True)
    Path(str(prefixo) + ".words.json").write_text(json.dumps({
        "audio": Path(args.audio).name, "modelo": f"faster-whisper {args.modelo} int8",
        "idioma_detectado": info.language, "metricas": metricas,
        "palavras": palavras,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    keywords = {normalizar_token(k) for k in args.keyword}
    Path(str(prefixo) + ".ass").write_text(
        gerar_ass(palavras, keywords), encoding="utf-8")
    print(f"OK {prefixo} cobertura={metricas['cobertura']} "
          f"wer~{metricas['wer_aprox']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
