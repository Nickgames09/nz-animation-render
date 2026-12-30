"""Particionamento determinístico de frames e concatenação sem recodificar imagem."""
import argparse
import json
import subprocess
import tempfile
from fractions import Fraction
from pathlib import Path


def partition(frames, parts):
    if not 1 <= parts <= frames:
        raise ValueError("Exigir 1 <= partes <= quadros")
    return [(i * frames // parts, (i + 1) * frames // parts) for i in range(parts)]


def probe(path):
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_streams", "-of", "json", str(path)],
        check=True, capture_output=True, text=True,
    )
    streams = json.loads(result.stdout)["streams"]
    if len(streams) != 1 or streams[0]["codec_type"] != "video":
        raise ValueError(f"{path}: esperado exatamente um stream de vídeo mudo")
    v = streams[0]
    return {
        "frames": int(v["nb_frames"]),
        "fps": Fraction(v["avg_frame_rate"]),
        "cadence": Fraction(v["r_frame_rate"]),
        "signature": tuple(v.get(k) for k in (
            "codec_name", "profile", "width", "height", "pix_fmt", "sample_aspect_ratio",
            "color_range", "color_space", "color_transfer", "color_primaries", "time_base",
        )),
        "width": v["width"], "height": v["height"],
    }


def verify(path, frames, fps, width, height):
    info = probe(path)
    if (info["frames"], info["fps"], info["cadence"], info["width"], info["height"]) != (
        frames, fps, fps, width, height
    ):
        raise ValueError(f"{path}: quantidade, cadência ou geometria incorreta: {info}")
    return info


def assemble(root, output, frames, parts, fps=30, width=1080, height=1920):
    root, output = Path(root), Path(output)
    spans = partition(frames, parts)
    expected = {f"part-{i}" for i in range(parts)}
    found = {p.name for p in root.glob("part-*") if p.is_dir()}
    if found != expected:
        raise ValueError(f"Partes ausentes ou inesperadas: {found ^ expected}")
    files = [root / f"part-{i}" / "part.mp4" for i in range(parts)]
    signatures = {
        verify(p, b - a, fps, width, height)["signature"]
        for p, (a, b) in zip(files, spans)
    }
    if len(signatures) != 1:
        raise ValueError("Partes com parâmetros de imagem incompatíveis")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as work:
        work = Path(work)
        listing = work / "parts.ffconcat"
        # Caminhos são locais, enumerados acima, e escapados para ffconcat.
        lines = ["ffconcat version 1.0"]
        for p in files:
            escaped = str(p.resolve()).replace("'", "'\\''")
            lines.append(f"file '{escaped}'")
        listing.write_text("\n".join(lines) + "\n", encoding="utf8")
        temp = work / "joined.mp4"
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0",
            "-i", str(listing), "-map", "0:v:0", "-c:v", "copy", "-an",
            "-movflags", "+faststart", str(temp),
        ], check=True)
        verify(temp, frames, fps, width, height)
        temp.replace(output)
    print(f"{frames} quadros, {fps} fps, {width}x{height}, {parts} partes; imagem sem recodificação")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("operation", choices=("plan", "join"))
    p.add_argument("--frames", type=int, required=True)
    p.add_argument("--parts", type=int, required=True)
    p.add_argument("--fps", type=int, default=30)
    p.add_argument("--index", type=int)
    p.add_argument("--root", type=Path)
    p.add_argument("--output", type=Path)
    args = p.parse_args()
    if args.fps <= 0: p.error("fps deve ser positivo")
    if args.operation == "plan":
        spans = partition(args.frames, args.parts)
        if args.index is None or not 0 <= args.index < len(spans):
            p.error("índice inválido")
        a,b = spans[args.index]
        print(f"{a / args.fps:.9f} {b / args.fps:.9f} {b-a}")
    else:
        if not args.root or not args.output: p.error("join exige --root e --output")
        assemble(args.root,args.output,args.frames,args.parts,args.fps)


if __name__ == "__main__":
    main()
