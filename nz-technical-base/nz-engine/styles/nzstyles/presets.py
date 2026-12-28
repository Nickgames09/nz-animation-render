"""Carga/validação dos presets JSON dos packs (schema nz-style-preset/1)."""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Termos de marca/franquia proibidos em qualquer output dos packs.
BANNED = ["minecraft", "roblox", "the sims", "sims", "playstation", "ps2",
          "ps1", "nintendo", "xbox", "lego", "fortnite"]

REQUIRED = ("id", "name", "geometry", "palette", "material", "lighting",
            "camera", "render", "elements", "demo")


def load_presets():
    out = {}
    for path in sorted((ROOT / "presets").glob("*.json")):
        if path.name == "catalogo-3d.json":
            continue
        preset = json.loads(path.read_text(encoding="utf-8"))
        validate_preset(preset)
        out[preset["id"]] = preset
    return out


def validate_preset(p):
    errs = [f"campo ausente: {k}" for k in REQUIRED if k not in p]
    mat, ren = p.get("material", {}), p.get("render", {})
    if not 0.0 <= mat.get("roughness", -1) <= 1.0:
        errs.append("material.roughness fora de 0..1")
    if not 0.1 <= ren.get("resolution_scale", -1) <= 1.0:
        errs.append("render.resolution_scale fora de 0.1..1")
    if ren.get("pixelation", 0) < 1:
        errs.append("render.pixelation < 1")
    for color in p.get("palette", {}).get("colors", []):
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
            errs.append(f"cor inválida: {color}")
    text = json.dumps(p, ensure_ascii=False).lower()
    for term in BANNED:
        if term in text:
            errs.append(f"termo de marca proibido no preset: {term}")
    if errs:
        raise ValueError(f"preset {p.get('id', '?')}: " + "; ".join(errs))
    return True


def to_scene_hint(preset):
    """Ponte para a NZ Engine: descreve como o pack entra numa spec
    (elemento de cenário + câmera), sem acoplar ao render atual."""
    return {
        "style_pack": preset["id"],
        "camera": {"move": "push_in", "amount": 0.8},
        "elements": [{"type": f"style:{preset['id']}", "depth": 0.6,
                      "grounded": True, "contact_shadow": True}],
        "note": ("Painter futuro registra style:<id> em elements.PAINTERS "
                 "chamando nzstyles.render_demo; até lá, demos são "
                 "standalone e os parâmetros guiam a produção."),
    }
