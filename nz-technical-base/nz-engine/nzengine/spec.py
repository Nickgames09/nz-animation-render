"""Spec declarativa JSON: validação, timeline, legendas e visemas.

Uma spec descreve o filme inteiro (cenas, câmera, camadas, personagem,
partículas, narração e legendas). O render é função pura de (spec, t):
mesma spec + mesmo t => mesmo frame, sempre.
"""
import json, re
from pathlib import Path

CAMERA_MOVES = {"push_in", "pull_out", "pan_left", "pan_right", "tilt_up", "tilt_down", "arc"}
EXPRESSIONS = {"surprised", "happy", "determined", "wink", "amazed", "proud", "curious"}
POSES = {"point", "wave", "shrug", "hold", "celebrate", "think", "present", "fly"}

class SpecError(ValueError):
    pass

def load_spec(path):
    spec = json.loads(Path(path).read_text(encoding="utf-8"))
    validate(spec)
    return spec

def duration(spec):
    return sum(s["duration"] for s in spec["scenes"])

def scene_at(spec, t):
    """Retorna (índice, cena, t_local, t_inicio_absoluto)."""
    acc = 0.0
    for i, s in enumerate(spec["scenes"]):
        if t < acc + s["duration"] or i == len(spec["scenes"]) - 1:
            return i, s, min(max(t - acc, 0.0), s["duration"]), acc
        acc += s["duration"]
    raise AssertionError

def validate(spec):
    errs = []
    meta = spec.get("meta", {})
    for k in ("title", "width", "height", "fps"):
        if k not in meta: errs.append(f"meta.{k} ausente")
    scenes = spec.get("scenes", [])
    if len(scenes) < 6: errs.append(f"cenas insuficientes: {len(scenes)} < 6 (regra NZ)")
    for i, s in enumerate(scenes):
        tag = f"cena {i} ({s.get('id','?')})"
        if s.get("duration", 0) <= 0: errs.append(f"{tag}: duração inválida")
        cam = s.get("camera", {})
        if cam.get("move") not in CAMERA_MOVES:
            errs.append(f"{tag}: câmera sem movimento válido ({cam.get('move')}) — 1 movimento/plano é obrigatório")
        depths = sorted({round(e.get("depth", 0.5), 2) for e in s.get("elements", [])})
        if len(depths) < 3:
            errs.append(f"{tag}: parallax com {len(depths)} profundidade(s) {depths} — mínimo 3 camadas")
        ch = s.get("character", {})
        if ch:
            if ch.get("expression", "happy") not in EXPRESSIONS:
                errs.append(f"{tag}: expressão desconhecida {ch.get('expression')}")
            if ch.get("pose", "present") not in POSES:
                errs.append(f"{tag}: pose desconhecida {ch.get('pose')}")
            if ch.get("grounded") and not ch.get("contact_shadow", True):
                errs.append(f"{tag}: personagem no chão sem sombra de contato")
        for e in s.get("elements", []):
            if "type" not in e: errs.append(f"{tag}: elemento sem type")
            if e.get("grounded") and not e.get("contact_shadow", True):
                errs.append(f"{tag}: elemento {e['type']} no chão sem sombra de contato")
        cap = s.get("caption", {})
        words = cap.get("words", [])
        if words:
            ts = [w["t0"] for w in words]
            if ts != sorted(ts): errs.append(f"{tag}: palavras da legenda fora de ordem")
            for w in words:
                if w["t1"] <= w["t0"]: errs.append(f"{tag}: palavra '{w['text']}' com tempo inválido")
                if w["t1"] > s["duration"] + 0.05: errs.append(f"{tag}: legenda vaza da cena ('{w['text']}')")
    if errs:
        raise SpecError("\n".join(errs))
    return True

# ---------- legendas palavra a palavra ----------
def word_timings(text, t0, t1, keywords=()):
    """Distribui palavras em [t0,t1] ponderando por comprimento + pausa em pontuação."""
    raw = text.split()
    weights = []
    for w in raw:
        wt = 0.55 + len(re.sub(r"[^\wÀ-ÿ]", "", w)) * 0.16
        if w.endswith((".", "!", "?", "…")): wt += 0.55
        elif w.endswith((",", ";", ":")): wt += 0.3
        weights.append(wt)
    total = sum(weights) or 1
    out, acc = [], t0
    kw = {k.lower().strip(".,!?") for k in keywords}
    for w, wt in zip(raw, weights):
        dur = (t1 - t0) * wt / total
        out.append({"text": w, "t0": round(acc, 3), "t1": round(acc + dur, 3),
                    "keyword": w.lower().strip(".,!?…") in kw})
        acc += dur
    return out

def caption_block(words, t, size=4):
    """Bloco de até `size` palavras contendo t; retorna (bloco, índice_ativo)."""
    if not words: return [], -1
    idx = 0
    for i, w in enumerate(words):
        if t >= w["t0"]: idx = i
    start = (idx // size) * size
    return words[start:start + size], idx - start

# ---------- visema simples a partir da palavra ativa ----------
def viseme_for(word):
    """Forma da boca: 'closed' (m/b/p), 'round' (o/u), 'wide' (e/i), 'open' (a), 'rest'."""
    if not word: return "rest"
    w = word.lower()
    for ch in w:
        if ch in "mbp": return "closed"
        if ch in "ouóôú": return "round"
        if ch in "eiéêí": return "wide"
        if ch in "aáàâã": return "open"
    return "open"
