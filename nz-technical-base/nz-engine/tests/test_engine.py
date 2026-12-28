"""Testes da NZ Engine (rodar: python3 -m pytest tests/ ou python3 tests/test_engine.py)."""
import copy, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from nzengine import spec as spec_mod
from nzengine.easing import smoothstep, ease_out_back, clamp01
from nzengine.render import Renderer, frame_hash

SPEC = spec_mod.load_spec(Path(__file__).resolve().parents[1] / "examples" / "mel.json")

def test_spec_valida_e_estrutura():
    assert len(SPEC["scenes"]) >= 6
    for s in SPEC["scenes"]:
        depths = {round(e.get("depth", .5), 2) for e in s["elements"]}
        assert len(depths) >= 3, s["id"]
        assert s["camera"]["move"] in spec_mod.CAMERA_MOVES

def test_spec_rejeita_cena_parada_e_poucas_camadas():
    bad = copy.deepcopy(SPEC)
    bad["scenes"][0]["camera"]["move"] = "static"
    try:
        spec_mod.validate(bad); assert False
    except spec_mod.SpecError:
        pass
    bad2 = copy.deepcopy(SPEC)
    bad2["scenes"][0]["elements"] = bad2["scenes"][0]["elements"][:1]
    try:
        spec_mod.validate(bad2); assert False
    except spec_mod.SpecError:
        pass

def test_render_deterministico():
    r = Renderer(SPEC)
    assert frame_hash(r, 2.2) == frame_hash(r, 2.2)
    assert frame_hash(r, 2.2) != frame_hash(r, 2.7)
    # instâncias diferentes, mesmo frame (paralelismo seguro)
    assert frame_hash(Renderer(SPEC), 12.0) == frame_hash(r, 12.0)

def test_legenda_palavra_a_palavra():
    words = spec_mod.word_timings("Mel de três mil anos!", 0.1, 2.1, keywords=["três"])
    assert words[0]["t0"] == 0.1 and abs(words[-1]["t1"] - 2.1) < 0.01
    assert [w["t0"] for w in words] == sorted(w["t0"] for w in words)
    assert any(w["keyword"] for w in words)
    block, active = spec_mod.caption_block(words, words[2]["t0"] + 0.01)
    assert block[active]["text"] == words[2]["text"]

def test_visema():
    assert spec_mod.viseme_for("mel") == "closed"
    assert spec_mod.viseme_for("pote") == "closed"
    assert spec_mod.viseme_for("ouro") == "round"
    assert spec_mod.viseme_for("abelha") == "open"
    assert spec_mod.viseme_for("") == "rest"

def test_easing():
    assert smoothstep(0) == 0 and smoothstep(1) == 1
    assert clamp01(-2) == 0 and clamp01(2) == 1
    assert ease_out_back(1) == 1 and ease_out_back(0.7) > 1  # overshoot do pop

if __name__ == "__main__":
    for name, fn in sorted(globals().items()):
        if name.startswith("test_"):
            fn(); print("OK", name)
    print("todos os testes passaram")

def test_glow_cache_limitado():
    # regressão 2026-12-19: raio contínuo no glow estourava RAM dos workers
    from PIL import Image
    from nzengine.drawkit import glow, _glow_cache
    img = Image.new("RGB", (540, 960))
    for i in range(400):
        glow(img, 270, 480, 120 + i * 0.9, "#ffbe3c", 40 + i % 80)
    assert len(_glow_cache) <= 130, len(_glow_cache)
