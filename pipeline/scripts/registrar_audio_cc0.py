#!/usr/bin/env python3
"""Registro de audio CC0: valida e adiciona entradas, NUNCA baixa nada.

Regra NZ: so entra no registro (e no canal) arquivo com licenca CC0-1.0
conferida na pagina do autor/pack, com URL, autor, data da conferencia e
sha256 do arquivo baixado manualmente. Pixabay (Content License) e Sonniss
(EULA royalty-free) NAO sao CC0 e sao rejeitados aqui de proposito -
ver AUDIO-CC0.md para o uso correto de cada fonte.

Uso:
  python scripts/registrar_audio_cc0.py --check audio-cc0/registro.json
  python scripts/registrar_audio_cc0.py --add audio-cc0/registro.json \
      --arquivo ~/Downloads/impactWood_light_000.ogg \
      --fonte Kenney --pack "Impact Sounds" --autor Kenney \
      --url https://kenney.nl/assets/impact-sounds --licenca CC0-1.0
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comum import sha256_arquivo  # noqa: E402

FONTES_NAO_CC0 = {"pixabay", "sonniss", "youtube audio library",
                  "youtube", "bbc", "incompetech"}
CAMPOS = ["arquivo", "fonte", "autor", "url_origem", "licenca",
          "data_conferencia", "sha256"]


def validar_entrada(entrada: dict) -> list[str]:
    erros = []
    for campo in CAMPOS:
        if not str(entrada.get(campo, "")).strip():
            erros.append(f"campo obrigatorio vazio: {campo}")
    if entrada.get("licenca") != "CC0-1.0":
        erros.append(f"licenca nao e CC0-1.0: {entrada.get('licenca')!r}")
    fonte = str(entrada.get("fonte", "")).strip().lower()
    if fonte in FONTES_NAO_CC0:
        erros.append(f"fonte {entrada.get('fonte')!r} nao e CC0 "
                     "(ver AUDIO-CC0.md); nao registrar como CC0")
    if not str(entrada.get("url_origem", "")).startswith("https://"):
        erros.append("url_origem precisa ser https da pagina do autor/pack")
    if not re.fullmatch(r"[0-9a-f]{64}", str(entrada.get("sha256", ""))):
        erros.append("sha256 invalido (64 hex minusculo)")
    try:
        date.fromisoformat(str(entrada.get("data_conferencia", "")))
    except ValueError:
        erros.append("data_conferencia precisa ser AAAA-MM-DD")
    if entrada.get("status") not in (None, "aprovado"):
        erros.append(f"status nao aprovado: {entrada.get('status')!r}")
    return erros


def carregar(path: Path) -> list[dict]:
    if not path.exists():
        return []
    dados = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(dados, list):
        raise ValueError("registro precisa ser uma lista JSON")
    return dados


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--check", metavar="REGISTRO")
    ap.add_argument("--add", metavar="REGISTRO")
    ap.add_argument("--arquivo", help="arquivo ja baixado manualmente")
    ap.add_argument("--fonte")
    ap.add_argument("--pack", default="")
    ap.add_argument("--autor")
    ap.add_argument("--url")
    ap.add_argument("--licenca", default="CC0-1.0")
    ap.add_argument("--data", default=date.today().isoformat())
    ap.add_argument("--notas", default="")
    args = ap.parse_args()

    if args.check:
        entradas = carregar(Path(args.check))
        problemas = [(e.get("arquivo", "?"), validar_entrada(e))
                     for e in entradas]
        ruins = [(n, errs) for n, errs in problemas if errs]
        for nome, errs in ruins:
            print(f"INVALIDO {nome}: {'; '.join(errs)}", file=sys.stderr)
        print(f"registro: {len(entradas)} entradas, {len(ruins)} invalidas")
        return 1 if ruins else 0

    if args.add:
        if not args.arquivo or not Path(args.arquivo).exists():
            print("--arquivo precisa existir (download e manual, com licenca "
                  "conferida antes)", file=sys.stderr)
            return 2
        entrada = {
            "arquivo": Path(args.arquivo).name,
            "fonte": args.fonte or "", "pack": args.pack,
            "autor": args.autor or "", "url_origem": args.url or "",
            "licenca": args.licenca, "data_conferencia": args.data,
            "sha256": sha256_arquivo(args.arquivo),
            "status": "aprovado", "notas": args.notas,
        }
        erros = validar_entrada(entrada)
        if erros:
            print("recusado: " + "; ".join(erros), file=sys.stderr)
            return 1
        destino = Path(args.add)
        entradas = carregar(destino)
        if any(e.get("sha256") == entrada["sha256"] for e in entradas):
            print("ja registrado (mesmo sha256)", file=sys.stderr)
            return 1
        entradas.append(entrada)
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(json.dumps(entradas, ensure_ascii=False, indent=2)
                           + "\n", encoding="utf-8")
        print(f"OK registrado {entrada['arquivo']} em {destino}")
        return 0

    ap.print_help()
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
