#!/usr/bin/env python3
"""Subgate comum para provas verticais. Nunca aprova arte, som ou publicação."""
import argparse
import hashlib
import json
import math
import subprocess
from fractions import Fraction
from pathlib import Path

from nz_cadencia import pares_suspeitos, pausas_breves
from nz_acabamento import probe, cadencia, orientacao_ok, examinar_quadros


def ranges(indices):
    result = []
    for i in indices:
        if result and i == result[-1][1] + 1:
            result[-1][1] = i
        else:
            result.append([i, i])
    return result


def revisar_prova(video, frames, width, fps=30):
    if type(frames) is not int or not 1 <= frames <= 36000:
        raise ValueError("Informe o total de quadros previsto pelo roteiro")
    if width not in (720, 1080) or fps not in (30, 60):
        raise ValueError("Prova vertical 720/1080 px, 30/60 fps")
    video = Path(video).resolve(strict=True)
    if not video.is_file():
        raise ValueError("Esperado um arquivo local")
    v, a, duration = probe(video)
    if not v:
        raise ValueError("Sem vídeo")
    failures = []
    def check(ok, message):
        if not ok:
            failures.append(message)
    height = width * 16 // 9
    check((v.get("width"), v.get("height")) == (width, height), "resolução")
    check((v.get("codec_name"), v.get("pix_fmt")) == ("h264", "yuv420p"), "H.264 4:2:0")
    check(orientacao_ok(v), "SAR/rotação")
    check(v.get("color_range") == "tv" and all(v.get(k) == "bt709" for k in
          ("color_primaries", "color_space", "color_transfer")), "BT.709 limitado")
    check(Fraction(v.get("avg_frame_rate", "0")) == fps, "FPS")
    check(math.isfinite(duration) and abs(duration - frames/fps) <= 1/fps, "duração")
    timing = cadencia(video, fps)
    check(timing["cfr"], "PTS/CFR")
    deltas = []
    n, uniform, pauses = examinar_quadros(video, fps, deltas=deltas)
    pairs = pares_suspeitos(deltas, fps)
    short = pausas_breves(deltas, fps)
    check(fps != 60 or not pairs, "60 fps com movimento alternado: conferir duplicação de quadros")
    check(n == frames, "total de quadros decodificados")
    check(not uniform, "quadros uniformes")
    check(not pauses, "pausa a revisar (>=750 ms)")
    with video.open("rb") as handle:
        digest = hashlib.file_digest(handle, "sha256").hexdigest()
    return {"schema":3, "pares_suspeitos_60fps":pairs if fps == 60 else [],
            "pares_suspeitos":pairs, "pausas_breves":short,
            "revisao_visual_sugerida":bool(pairs or short or pauses or uniform),
            "indice":"quadros a partir de zero, limites inclusivos", "arquivo":video.name, "sha256":digest,
            "prova_tecnica":"REVISAR" if failures else "SEM_ALERTA_DETECTADO",
            "arte":"PENDENTE", "publicacao":False, "quadros_previstos":frames,
            "quadros_decodificados":n, "fps":str(v.get("avg_frame_rate")),
            "resolucao":[v.get("width"), v.get("height")], "duracao_s":duration,
            "tem_audio":bool(a), "uniformes_total":len(uniform),
            "uniformes_intervalos":ranges(uniform), "pausas_intervalos":pauses,
            "falhas":failures, "limite":"Revisar arte e som. Pausas podem ser intencionais."}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("video", type=Path)
    p.add_argument("--quadros", type=int, required=True)
    p.add_argument("--largura", type=int, choices=(720,1080), required=True)
    p.add_argument("--fps", type=int, choices=(30,60), default=30)
    args = p.parse_args()
    try:
        report = revisar_prova(args.video,args.quadros,args.largura,args.fps)
        print(json.dumps(report,indent=2,ensure_ascii=False,allow_nan=False))
        return 2 if report["falhas"] else 0
    except (OSError, ValueError, KeyError, TypeError, ZeroDivisionError, subprocess.SubprocessError) as error:
        print(json.dumps({"prova_tecnica":"REVISAR","arte":"PENDENTE","publicacao":False,"erro":str(error)},ensure_ascii=False))
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
