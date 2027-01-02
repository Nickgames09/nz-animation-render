#!/usr/bin/env python3
"""Verify a rendered MP4 before review/commit-back. FFmpeg only in the authorized runner.

Encoded frame cadence is not a claim of native animation poses or artistic quality.
No audio creation, normalization, re-encoding, publication or network access.
"""
import argparse
import json
import hashlib
import re
import subprocess
from fractions import Fraction
from pathlib import Path


def check_video(info, frames, *, size=None, fps=None, count=None, native_fps=None, bt709=False):
    streams = info["streams"]
    videos = [s for s in streams if s["codec_type"] == "video"]
    audios = [s for s in streams if s["codec_type"] == "audio"]
    if len(videos) != 1 or len(audios) > 1 or len(streams) != len(videos) + len(audios):
        raise ValueError("Esperado um vídeo e no máximo um áudio")
    v = videos[0]
    w, h = int(v["width"]), int(v["height"])
    if w * 16 != h * 9 or w < 720 or (size and (w, h) != size):
        raise ValueError("Resolução vertical fora do contrato")
    if v["codec_name"] != "h264" or v.get("pix_fmt") != "yuv420p":
        raise ValueError("Esperado H.264 yuv420p")
    if v.get("sample_aspect_ratio") not in ("1:1", "N/A", None):
        raise ValueError("Pixels não quadrados")
    if any(float(x.get("rotation", 0)) % 360 for x in v.get("side_data_list", [])):
        raise ValueError("Metadado de rotação incompatível")
    if bt709 and any(v.get(k)!="bt709" for k in ("color_space","color_transfer","color_primaries")):
        raise ValueError("Metadados BT.709 ausentes ou divergentes")
    rate = Fraction(v["avg_frame_rate"])
    if not 15 <= rate <= 60 or (fps and rate != fps):
        raise ValueError("Cadência codificada diferente da declarada")
    if Fraction(v["r_frame_rate"]) != rate:
        raise ValueError("Taxas de quadros divergentes")
    pts = [int(f["best_effort_timestamp"]) for f in frames]
    tb = Fraction(v["time_base"])
    if tb <= 0 or not pts or int(v["nb_frames"]) != len(pts):
        raise ValueError("Contagem ou timestamps inválidos")
    if count is not None and len(pts) != count:
        raise ValueError("Quadros ausentes ou excedentes")
    # MP4 timescale may round each sample to the closest tick. Never allow
    # missing/repeated timestamps or cumulative drift of even one pose.
    ideal = 1 / rate
    tolerance = min(tb, Fraction(11, 10000))
    if abs(pts[0] * tb) > tolerance or any(b <= a for a, b in zip(pts, pts[1:])):
        raise ValueError("PTS não começa em zero ou não avança")
    drift = max(abs((p - pts[0]) * tb - i * ideal) for i, p in enumerate(pts))
    if drift > tolerance:
        raise ValueError("PTS irregular ou deriva acumulada")
    duration = len(pts) / rate
    if abs(Fraction(v["duration"]) - duration) > tolerance + Fraction(1, 1000000):
        raise ValueError("Duração de vídeo incompatível com os quadros")
    if audios:
        a = audios[0]
        if abs(Fraction(a["duration"]) - duration) > Fraction(85, 1000):
            raise ValueError("Áudio e vídeo com durações diferentes")
    if native_fps and (native_fps <= 0 or native_fps > rate):
        raise ValueError("Cadência de poses incompatível com a de entrega")
    return {"width": w, "height": h, "encoded_fps": str(rate),
            "encoded_frames": len(pts), "duration_seconds": float(duration),
            "max_pts_drift_ms": float(drift * 1000),
            "native_fps_declared": str(native_fps) if native_fps else None,
            "expected_frames_declared": count, "audio_streams": len(audios),
            "color": {k: v.get(k) for k in ("color_space", "color_transfer", "color_primaries")}}


def run_probe(path):
    def probe(*args):
        cmd = ["ffprobe", "-v", "error", *args, "-of", "json", str(path)]
        result = subprocess.run(cmd, check=True, capture_output=True, text=True)
        if result.stderr.strip():
            raise ValueError("ffprobe reportou erro")
        return json.loads(result.stdout)
    info = probe("-show_streams")
    frames = probe("-select_streams", "v:0", "-show_frames", "-show_entries", "frame=best_effort_timestamp")["frames"]
    return info, frames


def inspect_pixels(path, log_path):
    # Deliberate short holds and low-frame-rate animation are valid; only
    # sustained black/near-still intervals are flagged for manual correction.
    # No interpolation, deduplication or requirement of unique pixels.
    cmd = ["ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-xerror",
           "-i", str(path), "-map", "0:v:0", "-an",
           "-vf", "blackdetect=d=0.20:pix_th=0.10:pic_th=0.98,scale=180:320,freezedetect=n=-50dB:d=0.75",
           "-f", "null", "-"]
    with log_path.open("w", encoding="utf8") as log:
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=log, check=True)
    data = log_path.read_text(encoding="utf8")
    events = [l.strip() for l in data.splitlines()
              if re.search(r"\b(?:black_start|freeze_start):", l)]
    if events:
        raise ValueError("Intervalo escuro ou quase imóvel: revisar video-qa.log")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("video", type=Path)
    ap.add_argument("--report", required=True, type=Path)
    ap.add_argument("--size", type=lambda s: tuple(map(int, s.split("x"))))
    ap.add_argument("--fps", type=Fraction)
    ap.add_argument("--frames", type=int)
    ap.add_argument("--native-fps", type=Fraction, help="Declarado pelo motor, não medido pelo MP4")
    ap.add_argument("--bt709", action="store_true")
    args = ap.parse_args(argv)
    report = {"schema": "nz-video-qa/1", "qa_tecnico": "FAIL",
              "qa_artistico": "PENDENTE", "publicacao": False, "native_motion_verified": False}
    args.report.parent.mkdir(parents=True, exist_ok=True)
    try:
        if not args.video.is_file() or args.video.stat().st_size == 0:
            raise ValueError("MP4 ausente ou vazio")
        info, frames = run_probe(args.video)
        report.update(check_video(info, frames, size=args.size, fps=args.fps,
                                  count=args.frames, native_fps=args.native_fps, bt709=args.bt709))
        inspect_pixels(args.video, args.report.with_suffix(".log"))
        with args.video.open("rb") as src:
            report["sha256"] = hashlib.file_digest(src,"sha256").hexdigest()
        report["qa_tecnico"] = "PASS"
    except (OSError, subprocess.CalledProcessError, KeyError, ValueError, TypeError,
            ZeroDivisionError, OverflowError) as exc:
        report["erro"] = str(exc)
    finally:
        args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print("NZ QA:", report["qa_tecnico"], report.get("erro", "arquivo técnico válido; arte pendente"))
    return int(report["qa_tecnico"] != "PASS")


if __name__ == "__main__":
    raise SystemExit(main())
