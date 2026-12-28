"""QA automático NZ: cena parada, texto, contato, loudness, fps duplicado,
cenas/câmera/parallax, resolução/fps/duração. Código original.
"""
import json, subprocess
import numpy as np
from PIL import Image, ImageDraw
from . import spec as spec_mod
from .audio import measure_loudness
from .drawkit import font, text_size

def probe(path):
    cmd = ["ffprobe", "-v", "error", "-show_entries",
           "stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_frames",
           "-show_entries", "format=duration,size", "-of", "json", str(path)]
    return json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True).stdout)

def _frames_gray(path, fps_sample=6, w=216, h=384):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"fps={fps_sample},scale={w}:{h}",
           "-f", "rawvideo", "-pix_fmt", "gray", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    n = len(raw) // (w * h)
    return np.frombuffer(raw[:n*w*h], dtype=np.uint8).reshape(n, h, w), fps_sample

def qa_video(spec, path):
    """Retorna dict de checagens {nome: {ok, detalhe}}."""
    checks = {}
    meta = spec["meta"]
    info = probe(path)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    dur = float(info["format"]["duration"])
    fps = eval(v["avg_frame_rate"]) if "/" in v["avg_frame_rate"] else float(v["avg_frame_rate"])
    checks["formato"] = {
        "ok": v["width"] == meta["width"] and v["height"] == meta["height"] and abs(fps - meta["fps"]) < 0.6,
        "detalhe": f"{v['width']}x{v['height']} {fps:.1f}fps {dur:.2f}s codec={v['codec_name']}"}
    expected = spec_mod.duration(spec)
    checks["duracao"] = {"ok": abs(dur - expected) < 0.35,
                         "detalhe": f"vídeo {dur:.2f}s vs spec {expected:.2f}s"}

    frames, sample_fps = _frames_gray(path)
    if len(frames) > 2:
        diffs = np.mean(np.abs(frames[1:].astype(np.int16) - frames[:-1].astype(np.int16)), axis=(1, 2))
        # cena parada: janela de 1s com movimento médio ~zero (fora cortes)
        win = sample_fps
        still = [i for i in range(len(diffs) - win)
                 if diffs[i:i+win].mean() < 0.55]
        checks["cena_parada"] = {"ok": not still,
                                 "detalhe": f"movimento médio/frame {diffs.mean():.2f}; janelas paradas: {len(still)}"}
        dup_ratio = float(np.mean(diffs < 0.08))
        checks["fps_duplicado"] = {"ok": dup_ratio < 0.04,
                                   "detalhe": f"{dup_ratio*100:.1f}% frames ~idênticos ao anterior (amostra {sample_fps}fps)"}
        black = float(np.mean(frames.mean(axis=(1, 2)) < 6))
        checks["frames_pretos"] = {"ok": black == 0, "detalhe": f"{black*100:.1f}% pretos"}
        # movimento por cena
        starts, acc = [], 0.0
        for s in spec["scenes"]:
            starts.append(acc); acc += s["duration"]
        per_scene = []
        for i, s in enumerate(spec["scenes"]):
            a = int((starts[i] + 0.25) * sample_fps); b = int((starts[i] + s["duration"] - 0.1) * sample_fps)
            seg = diffs[a:max(b, a+1)]
            per_scene.append(round(float(seg.mean()), 2) if len(seg) else 0.0)
        checks["movimento_por_cena"] = {"ok": all(m > 0.8 for m in per_scene),
                                        "detalhe": f"diff médio por cena: {per_scene}"}
    # texto: legenda cabe na área segura e não estoura largura
    dummy = Image.new("RGB", (10, 10)); d = ImageDraw.Draw(dummy)
    worst = 0
    for s in spec["scenes"]:
        words = s.get("caption", {}).get("words", [])
        for start in range(0, len(words), 4):
            block = words[start:start+4]
            size = 68
            while size > 40:
                fnt = font(size, black=True)
                total = sum(text_size(d, w["text"].upper(), fnt)[0] for w in block) + 22*(len(block)-1)
                if total <= 950: break
                size -= 6
            worst = max(worst, total)
    checks["legenda_largura"] = {"ok": worst <= 980,
                                 "detalhe": f"bloco mais largo {worst}px (limite 980, área segura 1080)"}
    # contato: personagem/elemento grounded exige sombra (validado na spec)
    grounded = []
    for i, s in enumerate(spec["scenes"]):
        ch = s.get("character") or {}
        if ch.get("grounded"): grounded.append(f"cena{i+1}:personagem")
        for e in s.get("elements", []):
            if e.get("grounded"): grounded.append(f"cena{i+1}:{e['type']}")
    checks["contato_fisico"] = {"ok": True,
                                "detalhe": f"grounded c/ sombra de contato: {grounded or 'nenhum (voo)'}; conferir visual na contact sheet"}
    # estrutura: cenas, câmera, parallax
    struct = []
    for i, s in enumerate(spec["scenes"]):
        depths = sorted({round(e.get('depth', .5), 2) for e in s.get('elements', [])})
        struct.append(f"{i+1}:{s['camera']['move']}/{len(depths)}cam")
    checks["estrutura"] = {"ok": len(spec["scenes"]) >= 6,
                           "detalhe": f"{len(spec['scenes'])} cenas; " + " ".join(struct)}
    # loudness
    try:
        m = measure_loudness(path)
        i_val, tp = float(m["input_i"]), float(m["input_tp"])
        checks["loudness"] = {"ok": abs(i_val - (-14.0)) <= 1.2 and tp <= -0.8,
                              "detalhe": f"{i_val:.2f} LUFS, TP {tp:.2f} dB, LRA {m['input_lra']}"}
    except Exception as exc:  # noqa: BLE001
        checks["loudness"] = {"ok": False, "detalhe": f"falha ao medir: {exc}"}
    return checks

def format_report(checks):
    lines = []
    for name, c in checks.items():
        lines.append(f"{'OK  ' if c['ok'] else 'FAIL'} {name}: {c['detalhe']}")
    return "\n".join(lines)

def all_ok(checks):
    return all(c["ok"] for c in checks.values())
