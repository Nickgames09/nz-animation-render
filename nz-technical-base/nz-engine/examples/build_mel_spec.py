"""Gera examples/mel.json a partir das durações reais da narração pt-BR.
Uso: python3 examples/build_mel_spec.py  (narração em build/narr/lineN.mp3)
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from nzengine import spec as spec_mod
from nzengine.audio import decode_audio, trim_silence, SR

ROOT = Path(__file__).resolve().parents[1]
LINES = [
    ("Mel de três mil anos, ainda comestível? Parece lenda... mas a química explica!",
     ["três", "mil", "anos", "comestível", "química"]),
    ("Potes selados foram achados em tumbas do Egito antigo, com o mel preservado.",
     ["selados", "tumbas", "Egito", "preservado"]),
    ("Primeiro segredo: o mel tem pouquíssima água livre. Sem água, bactéria e fungo não vivem.",
     ["segredo", "pouquíssima", "água", "bactéria", "fungo"]),
    ("Segundo: ele é ácido e libera um antisséptico natural. Micróbio nenhum aguenta!",
     ["ácido", "antisséptico", "Micróbio", "nenhum"]),
    ("E as abelhas ainda selam cada favo com cera, como uma tampa perfeita.",
     ["abelhas", "selam", "cera", "tampa", "perfeita"]),
    ("Fechado e seco, o mel atravessa séculos... e até milênios!",
     ["Fechado", "seco", "séculos", "milênios"]),
    ("Você provaria um mel milenar? Comenta aí e segue a Ene Zê animações!",
     ["provaria", "milenar", "Comenta", "segue"]),
]
CAPTION_LINES = [l.replace("Ene Zê", "NZ") for l, _ in LINES]

def scene_designs():
    return [
        dict(id="gancho-tumba", camera={"move": "push_in", "amount": 1.0, "shake": 1.6},
             particles={"type": "dust", "count": 70, "color": "#ffcf7a", "speed": 18, "size": 4},
             character={"x": 252, "y": 930, "scale": 0.8, "pose": "point", "expression": "surprised",
                        "look": [1, 0.2], "enter": "left", "depth": 0.92, "seed": 1},
             elements=[
                 {"type": "tomb_wall", "depth": 0.22, "seed": 9, "arch_x": 590, "arch_y": 800},
                 {"type": "torch", "x": 118, "y": 1300, "scale": 1.0, "depth": 0.55, "seed": 2},
                 {"type": "torch", "x": 972, "y": 1300, "scale": 1.0, "depth": 0.55, "seed": 5},
                 {"type": "ground", "y": 1470, "depth": 0.72, "color": "#4a3220", "seed": 5},
                 {"type": "jar", "x": 600, "y": 1430, "scale": 1.02, "depth": 0.82, "label": "3000",
                  "grounded": True, "contact_shadow": True, "seed": 2},
                 {"type": "title", "x": 540, "y": 268, "depth": 0.95, "text": "MEL DE\n3.000 ANOS?!",
                  "size": 124, "accent_line": 1, "at": 0.25},
                 {"type": "fg_leaves", "depth": 1.3, "color": "#120a04", "count": 7, "seed": 21},
             ]),
        dict(id="egito", camera={"move": "pan_right", "amount": 1.0},
             particles={"type": "pollen", "count": 60, "color": "#ffe9a8", "speed": 22, "size": 4},
             character={"x": 700, "y": 900, "scale": 0.92, "pose": "present", "expression": "proud",
                        "look": [-0.6, 0.3], "enter": "right", "depth": 0.9, "seed": 2},
             elements=[
                 {"type": "sky", "top": "#3b2a6b", "mid": "#c65d3b", "bottom": "#f7b733",
                  "sun_x": 790, "sun_y": 420, "sun_r": 96, "clouds": 5, "seed": 7, "depth": 0.1},
                 {"type": "hills", "y": 1120, "depth": 0.28, "color": "#a86a34", "amp": 70, "seed": 3},
                 {"type": "pyramid", "x": 350, "y": 1210, "scale": 1.12, "depth": 0.38, "grounded": True},
                 {"type": "pyramid", "x": 845, "y": 1245, "scale": 0.62, "depth": 0.45, "grounded": True},
                 {"type": "hills", "y": 1330, "depth": 0.52, "color": "#c98a44", "amp": 46, "seed": 8},
                 {"type": "column", "x": 152, "y": 1520, "scale": 0.92, "depth": 0.62, "seed": 11, "grounded": True},
                 {"type": "palm", "x": 918, "y": 1505, "scale": 0.95, "depth": 0.66, "seed": 4, "grounded": True},
                 {"type": "ground", "y": 1465, "depth": 0.74, "color": "#b97e38", "seed": 6},
                 {"type": "jar", "x": 318, "y": 1475, "scale": 0.6, "depth": 0.84, "label": "EGITO",
                  "grounded": True, "contact_shadow": True, "seed": 3},
                 {"type": "flowers", "y": 1510, "depth": 0.95, "count": 9, "seed": 8},
             ]),
        dict(id="sem-agua", camera={"move": "push_in", "amount": 0.9},
             particles={"type": "bubbles", "count": 46, "color": "#bfeaff", "speed": 30, "size": 7},
             character={"x": 878, "y": 1060, "scale": 0.86, "pose": "point", "expression": "determined",
                        "look": [-1, -0.2], "flip": -1, "enter": "right", "depth": 0.94, "seed": 3},
             elements=[
                 {"type": "sky", "top": "#0d2b45", "mid": "#14586b", "bottom": "#7a4a12",
                  "sun": False, "clouds": 0, "depth": 0.1},
                 {"type": "honeycomb", "x": 540, "y": 560, "scale": 1.18, "depth": 0.26,
                  "cols": 7, "rows": 5, "seed": 4},
                 {"type": "drop_world", "x": 462, "y": 930, "scale": 1.0, "depth": 0.58, "seed": 6},
                 {"type": "microbe", "x": 700, "y": 800, "scale": 0.85, "depth": 0.86, "seed": 1,
                  "flee": True, "flee_at": 1.6, "flee_dx": 430, "flee_dy": -190, "color": "#7ac74f"},
                 {"type": "microbe", "x": 300, "y": 1120, "scale": 0.62, "depth": 0.88, "seed": 4,
                  "flee": True, "flee_at": 2.1, "flee_dx": -460, "flee_dy": 150, "color": "#c77ac7"},
                 {"type": "gauge", "x": 470, "y": 1415, "scale": 1.05, "depth": 0.92,
                  "label": "ÁGUA LIVRE", "from": 0.85, "to": 0.17},
                 {"type": "fg_leaves", "depth": 1.28, "color": "#0a2432", "count": 8, "seed": 17},
             ]),
        dict(id="acido", camera={"move": "arc", "amount": 1.0},
             particles={"type": "bubbles", "count": 54, "color": "#bfeaff", "speed": 36, "size": 8},
             character={"x": 205, "y": 520, "scale": 0.7, "pose": "shrug", "expression": "amazed",
                        "look": [0.8, 0.4], "enter": "left", "depth": 0.94, "seed": 4},
             elements=[
                 {"type": "sky", "top": "#241640", "mid": "#4a2a5e", "bottom": "#8a4a12",
                  "sun": False, "clouds": 0, "depth": 0.1},
                 {"type": "honeycomb", "x": 540, "y": 1500, "scale": 1.25, "depth": 0.24,
                  "cols": 7, "rows": 4, "seed": 12},
                 {"type": "ground", "y": 1485, "depth": 0.7, "color": "#3a2440", "seed": 9},
                 {"type": "jar", "x": 560, "y": 1425, "scale": 0.96, "depth": 0.78, "label": "pH 4",
                  "grounded": True, "contact_shadow": True, "seed": 5},
                 {"type": "shield_bubbles", "x": 560, "y": 1020, "scale": 1.0, "depth": 0.9, "r": 385,
                  "label": "ÁCIDO + ANTISSÉPTICO", "label_pos": "top"},
                 {"type": "microbe", "x": 880, "y": 560, "scale": 0.8, "depth": 0.92, "seed": 7,
                  "flee": True, "flee_at": 0.9, "flee_dx": 480, "flee_dy": -240, "color": "#7ac74f"},
                 {"type": "microbe", "x": 190, "y": 1180, "scale": 0.66, "depth": 0.92, "seed": 9,
                  "flee": True, "flee_at": 1.4, "flee_dx": -480, "flee_dy": 120, "color": "#ff8a5c"},
             ]),
        dict(id="selo-cera", camera={"move": "pan_left", "amount": 1.0},
             particles={"type": "pollen", "count": 66, "color": "#fff3b0", "speed": 24, "size": 4},
             character={"x": 258, "y": 1195, "scale": 0.88, "pose": "wave", "expression": "happy",
                        "look": [0.7, -0.3], "enter": "bottom", "depth": 0.92, "seed": 5,
                        "grounded": True, "ground_y": 1470, "contact_shadow": True},
             elements=[
                 {"type": "sky", "top": "#2a6bb0", "mid": "#7ec8e3", "bottom": "#ffe9a8",
                  "sun_x": 170, "sun_y": 300, "sun_r": 88, "clouds": 6, "seed": 15, "depth": 0.1},
                 {"type": "hills", "y": 1080, "depth": 0.3, "color": "#4a9e5c", "amp": 80, "seed": 6},
                 {"type": "hills", "y": 1300, "depth": 0.5, "color": "#357a44", "amp": 52, "seed": 10},
                 {"type": "hive_branch", "x": 470, "y": 720, "scale": 1.0, "depth": 0.58, "seed": 3},
                 {"type": "ground", "y": 1460, "depth": 0.74, "color": "#2e6b3a", "seed": 12},
                 {"type": "honeycomb", "x": 722, "y": 1175, "scale": 0.74, "depth": 0.72,
                  "cols": 5, "rows": 4, "seed": 8},
                 {"type": "wax_seal", "x": 722, "y": 1005, "scale": 0.92, "depth": 0.88,
                  "at": 1.0, "label": "SELO DE CERA"},
                 {"type": "flowers", "y": 1500, "depth": 0.98, "count": 15, "seed": 14},
                 {"type": "grass_fg", "depth": 1.26, "color": "#1d4a2a", "count": 40, "seed": 13},
             ]),
        dict(id="milenios", camera={"move": "tilt_up", "amount": 1.0},
             particles={"type": "sparkles", "count": 52, "color": "#ffe9a8", "speed": 10, "size": 5},
             character={"x": 540, "y": 505, "scale": 0.82, "pose": "celebrate", "expression": "proud",
                        "look": [0, 0.5], "enter": "pop", "depth": 0.94, "seed": 6},
             elements=[
                 {"type": "sky", "top": "#14092e", "mid": "#33205e", "bottom": "#6b3a5e",
                  "sun": False, "clouds": 3, "seed": 19, "depth": 0.1},
                 {"type": "hills", "y": 1240, "depth": 0.3, "color": "#2c1c46", "amp": 64, "seed": 14},
                 {"type": "ground", "y": 1500, "depth": 0.68, "color": "#241640", "seed": 15},
                 {"type": "shelf_timeline", "x": 540, "y": 1035, "scale": 0.92, "depth": 0.6,
                  "jars": ["hoje", "100", "1000", "3000"], "years": 3000, "sky": "#241640"},
                 {"type": "fg_leaves", "depth": 1.28, "color": "#0d0620", "count": 8, "seed": 23},
             ]),
        dict(id="cta", camera={"move": "pull_out", "amount": 1.0},
             particles={"type": "sparkles", "count": 58, "color": "#ffe9a8", "speed": 10, "size": 5},
             character={"x": 795, "y": 905, "scale": 1.0, "pose": "wave", "expression": "wink",
                        "look": [-0.4, 0], "enter": "right", "depth": 0.92, "seed": 7},
             elements=[
                 {"type": "sky", "top": "#7a2a6b", "mid": "#e86a3b", "bottom": "#ffc93c",
                  "sun_x": 540, "sun_y": 560, "sun_r": 150, "clouds": 5, "seed": 27, "depth": 0.1},
                 {"type": "honeycomb", "x": 540, "y": 240, "scale": 1.05, "depth": 0.26,
                  "cols": 7, "rows": 3, "seed": 16},
                 {"type": "hills", "y": 1280, "depth": 0.45, "color": "#8a4a2b", "amp": 56, "seed": 18},
                 {"type": "ground", "y": 1465, "depth": 0.72, "color": "#6b3a1a", "seed": 20},
                 {"type": "jar", "x": 385, "y": 1440, "scale": 1.0, "depth": 0.84, "label": "PROVA?",
                  "grounded": True, "contact_shadow": True, "seed": 8},
                 {"type": "title", "x": 540, "y": 335, "depth": 0.95, "text": "VOCÊ\nPROVARIA?",
                  "size": 110, "accent_line": 1, "at": 0.2},
                 {"type": "nz_seal", "x": 808, "y": 1272, "scale": 0.72, "depth": 0.96,
                  "at": 1.7, "label": "@nz.anims"},
                 {"type": "flowers", "y": 1515, "depth": 0.98, "count": 11, "seed": 22},
                 {"type": "grass_fg", "depth": 1.26, "color": "#3a2410", "count": 34, "seed": 25},
             ]),
    ]

def main():
    designs = scene_designs()
    scenes, starts, acc = [], [], 0.0
    for i, ((line, kw), design) in enumerate(zip(LINES, designs)):
        clip = trim_silence(decode_audio(ROOT / "build" / "narr" / f"line{i+1}_fast.mp3"))
        narr_dur = len(clip) / SR
        dur = round(narr_dur + 0.5, 3)
        starts.append(acc); acc += dur
        scene = dict(design)
        scene["duration"] = dur
        scene["narr_offset"] = 0.14
        scene["caption"] = {"words": spec_mod.word_timings(
            CAPTION_LINES[i], 0.14, 0.14 + narr_dur, keywords=kw)}
        scenes.append(scene)
        print(f"cena {i+1} {design['id']}: narração {narr_dur:.2f}s cena {dur:.2f}s")
    cues = [{"t": 0.35, "type": "sparkle", "pan": 0.2},
            {"t": starts[1] + 0.5, "type": "plip", "pan": -0.3},
            {"t": starts[2] + 1.7, "type": "pop", "pan": 0.4},
            {"t": starts[3] + 1.0, "type": "pop", "pan": -0.4},
            {"t": starts[4] + 0.4, "type": "buzz", "pan": -0.35},
            {"t": starts[4] + 2.5, "type": "thud", "pan": 0.3},
            {"t": starts[5] + 2.6, "type": "sparkle", "pan": 0.0},
            {"t": starts[6] + 1.8, "type": "chime", "pan": 0.25}]
    spec = {
        "meta": {"title": "Mel de 3.000 anos — NZ Engine v1 (protótipo)",
                 "width": 1080, "height": 1920, "fps": 60, "lang": "pt-BR",
                 "fact_note": "Potes selados em tumbas egípcias + química do mel (pouca água livre, pH ácido, antisséptico natural). Ressalva: 'ainda comestível' é a lenda popular; o roteiro diz 'parece lenda, mas a química explica'."},
        "cover": {"title": "MEL DE\n3.000 ANOS?!", "subtitle": "ainda comestível?"},
        "audio": {"narration": [f"../build/narr/line{i+1}_fast.mp3" for i in range(7)],
                  "envelope": "envelope.json", "cues": cues},
        "scenes": scenes,
    }
    spec_mod.validate(spec)
    out = ROOT / "examples" / "mel.json"
    out.write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"total {acc:.2f}s -> {out}")

if __name__ == "__main__":
    main()
