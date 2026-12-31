"""Validate a single bounded Geo request on the explicitly selected motor route."""
import argparse
import hashlib
import json
import re
from pathlib import Path

KEYS = {"schema", "id", "motor", "peca", "modo"}
SLUG = re.compile(r"[a-z][a-z0-9_-]{0,45}\Z")
ROUTES = {
    "toon-pov": ("engines/toon-pov/nz", {"prova": (1, 900), "episodio": (1800, 3600)}),
    # Review candidate only: six seconds until real performance/artistic approval.
    "toonshorts-roundfolk": ("engines/roundfolk", {"prova": (1, 180)}),
}


def validate_request(root, req, expected_motor="toon-pov"):
    if not isinstance(req, dict) or set(req) != KEYS:
        raise ValueError("Pedido deve conter exatamente schema, id, motor, peca e modo")
    if type(req["schema"]) is not int or req["schema"] != 1:
        raise ValueError("Schema desconhecido")
    if expected_motor not in ROUTES or req["motor"] != expected_motor:
        raise ValueError("Motor não autorizado nesta fila")
    path,limits = ROUTES[expected_motor]
    if not isinstance(req["modo"], str) or req["modo"] not in limits:
        raise ValueError("Modo não autorizado nesta fila; publicação bloqueada")
    for key in ("id", "peca"):
        if not isinstance(req[key], str) or not SLUG.fullmatch(req[key]):
            raise ValueError(f"{key}: slug inválido")
    if req["peca"] == "ambas":
        raise ValueError("Uma peça por pedido")
    directory = Path(root).resolve() / path
    source = directory / (req["peca"] + ".json")
    if source.is_symlink() or not source.is_file() or source.resolve().parent != directory.resolve():
        raise ValueError("Peça ausente ou caminho inválido")
    if source.stat().st_size > 256 * 1024:
        raise ValueError("Peça excede limite de 256 KiB")
    data = source.read_bytes()
    try:
        piece = json.loads(data)
        if piece["tipo"] != req["modo"] or piece["motor"] != expected_motor:
            raise ValueError("Tipo e motor da peça precisam coincidir com o pedido")
        shots = piece["planos"]
        if not isinstance(shots, list) or not shots:
            raise ValueError("Planos ausentes")
        counts = [p["frames"] for p in shots]
        if any(type(n) is not int or n <= 0 for n in counts):
            raise ValueError("Cadência inválida")
        frames = sum(counts)
    except (KeyError, TypeError, json.JSONDecodeError) as exc:
        raise ValueError("Peça JSON inválida") from exc
    minimum, maximum = limits[req["modo"]]
    if not minimum <= frames <= maximum:
        raise ValueError(f"{req['modo']}: duração precisa estar entre {minimum} e {maximum} quadros")
    return {
        **req, "frames":frames, "fps":30,
        "sha256_peca":hashlib.sha256(data).hexdigest(),
        "publicacao":False, "estado_audio":"aguarda_voz_privada",
        "homologacao":"pendente",
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("request", type=Path)
    p.add_argument("--root", type=Path, default=Path("."))
    p.add_argument("--motor", choices=tuple(ROUTES), default="toon-pov")
    p.add_argument("--receipt", type=Path)
    p.add_argument("--github-env", action="store_true")
    args = p.parse_args()
    try:
        if args.request.stat().st_size > 16 * 1024:
            raise ValueError("Pedido excede limite de 16 KiB")
        receipt = validate_request(args.root, json.loads(args.request.read_text(encoding="utf8")),expected_motor=args.motor)
        if args.receipt:
            args.receipt.write_text(json.dumps(receipt, ensure_ascii=False, indent=2)+"\n", encoding="utf8")
        if args.github_env:
            print("PECA="+receipt["peca"])
            print("GEO_REQUEST_ID="+receipt["id"])
        else:
            print(json.dumps(receipt, ensure_ascii=False))
    except (OSError, ValueError) as exc:
        p.error(str(exc))


if __name__ == "__main__":
    main()
