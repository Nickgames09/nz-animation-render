#!/usr/bin/env python3
"""NZ: select external Agent Skills without loading their contents or running them."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import sys

GROUPS = {
    "hyperframes": ("hyperframes", "hyperframes-cli", "hyperframes-registry", "media-use", "reverse-any-video", "style-sampling"),
    "sprite-forge": ("codeart2d", "generate2dmap", "generate2dmedia", "generate2dsprite", "video2dsprite"),
    "animation-skills": ("anthropic", "breakdown", "dan-koe", "graph", "kurzgesagt", "low-poly", "map-route", "minecraft", "minimalistic-graphics", "ps2", "roblox", "sims", "stick-figure", "vox", "zach-3d-films", "zach-d-films"),
    "remotion": ("remotion-best-practices", "remotion-captions", "remotion-create", "remotion-docs", "remotion-elements", "remotion-interactivity", "remotion-license", "remotion-maps", "remotion-markup", "remotion-multimedia", "remotion-render", "remotion-saas", "remotion-studio", "remotion-upgrade"),
    "video-effects": ("effects",),
    "animated-shorts": ("cartoon-3d-short",),
}
REEL_REQUIRED = ("reel-skills-choose-style", "reel-skills-house-rules", "reel-skills-qa-gate", "reel-skills-word-highlight-caption")
REEL_EXPECTED = 72
ROUTES = {
    "rpg": ("codeart2d", "cartoon-3d-short", "reel-skills-game-story-shorts", "reel-skills-word-highlight-caption"),
    "character": ("codeart2d", "cartoon-3d-short"),
    "scene": ("codeart2d", "reel-skills-billboard-2-5d"),
    "style": ("reel-skills-choose-style",),
    "caption": ("reel-skills-word-highlight-caption",),
    "post": ("effects",),
    "short-2.5d": ("cartoon-3d-short", "reel-skills-billboard-2-5d"),
    "render": (),
    "qa": ("reel-skills-qa-gate",),
}
RENDERERS = {
    "nz": (),
    "hyperframes": ("hyperframes", "hyperframes-cli"),
    "remotion": ("remotion-render",),
    "reel": ("reel-skills-house-rules",),
}


def exists(root, name):
    return (root / name / "SKILL.md").is_file()


def doctor(root):
    groups = {}
    for group, names in GROUPS.items():
        missing = [name for name in names if not exists(root, name)]
        groups[group] = {"present": len(names) - len(missing), "expected": len(names), "missing": missing}
    reel_names = sorted(p.name for p in root.glob("reel-skills-*") if exists(root, p.name))
    groups["reel-skills"] = {"present": len(reel_names), "expected": REEL_EXPECTED,
                             "missing": [name for name in REEL_REQUIRED if name not in reel_names]}
    tools = {name: shutil.which(name) is not None for name in ("ffmpeg", "ffprobe", "node", "python3")}
    tools["browser"] = any(shutil.which(name) for name in ("chromium", "chromium-browser", "google-chrome", "microsoft-edge"))
    complete = all(g["present"] >= g["expected"] and not g["missing"] for g in groups.values())
    return {"skills_dir": str(root), "groups": groups, "total": sum(g["present"] for g in groups.values()),
            "tools": tools, "complete": complete, "runtime_verified": False}


def route(root, task, renderer, style=None, animation_skill=None):
    names = list(ROUTES[task]) + list(RENDERERS[renderer])
    if style:
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", style):
            raise ValueError("style deve ser um slug de Reel Skills, sem caminhos")
        names = [name for name in names if name != "reel-skills-choose-style"]
        names.append(f"reel-skills-{style}")
    if animation_skill:
        if animation_skill not in GROUPS["animation-skills"]:
            raise ValueError("animation skill desconhecida")
        names = [name for name in names if name != "reel-skills-choose-style"]
        names.append(animation_skill)
    names = list(dict.fromkeys(names))
    if "effects" in names:
        raise ValueError("effects indisponível para NZ comercial (PolyForm Noncommercial 1.0.0). Usar acabamento NZ.")
    return {"task": task, "renderer": renderer, "selected": [str(root / n / "SKILL.md") for n in names if exists(root, n)],
            "missing": [n for n in names if not exists(root, n)],
            "policy": "usar motor NZ existente por padrão; animação por código, sem I2V nem geração por modelo de imagem; codeart2d somente arte/rig procedural, não resolver mídia; sem instalar, executar ou baixar; QA e aprovação obrigatórios"}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skills-dir", type=Path, default=Path(os.environ.get("NZ_SKILLS_DIR", "~/.agents/skills")).expanduser())
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("doctor", help="confere manifestos e binários (não executa terceiros)")
    select = sub.add_parser("route", help="seleciona somente skills pertinentes")
    select.add_argument("task", choices=ROUTES)
    select.add_argument("--renderer", choices=RENDERERS, default="nz")
    styles = select.add_mutually_exclusive_group()
    styles.add_argument("--style", help="slug explícito de um pack Reel, sem substituir o catálogo NZ")
    styles.add_argument("--animation-skill", choices=GROUPS["animation-skills"], help="uma skill externa específica, apenas como referência técnica")
    args = parser.parse_args(argv)
    try:
        data = doctor(args.skills_dir.expanduser()) if args.command == "doctor" else route(args.skills_dir.expanduser(), args.task, args.renderer, args.style, args.animation_skill)
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps(data, ensure_ascii=False, indent=2))
    good = data["complete"] and all(data["tools"].values()) if args.command == "doctor" else not data["missing"]
    return 0 if good else 1


if __name__ == "__main__":
    sys.exit(main())
