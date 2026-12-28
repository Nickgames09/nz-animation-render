"""QA dos packs: schema, marcas, catálogo, determinismo e movimento."""
import hashlib, json
from pathlib import Path
from .catalog import build_catalog, taxonomy
from .presets import BANNED, ROOT, load_presets
from .render_demo import PACKS


def _hash(img):
    return hashlib.sha256(img.tobytes()).hexdigest()[:16]


def run_qa():
    checks = {}

    def add(name, ok, detail):
        checks[name] = {"ok": bool(ok), "detalhe": detail}

    presets = load_presets()
    add("presets", set(presets) == set(PACKS),
        f"{sorted(presets)} (schema + faixas validados na carga)")

    catalog = build_catalog()
    ids = [e["id"] for e in catalog]
    combos = {(e["family"], e["material"]["name"], e["lighting"]["name"])
              for e in catalog}
    add("catalogo", len(catalog) >= 630 and len(set(ids)) == len(ids)
        and len(combos) == len(catalog),
        f"{len(catalog)} estilos únicos família×material×luz; "
        f"espaço completo {taxonomy()['full_space_size']}")

    # nenhum termo de marca em presets/catálogo/nomes de demo
    blob = json.dumps(catalog).lower() + json.dumps(presets).lower()
    blob += " ".join(p.name.lower() for p in (ROOT / "demos").glob("*"))
    found = [b for b in BANNED if b in blob]
    add("sem_marcas", not found, f"termos proibidos encontrados: {found or 'nenhum'}")

    for pid, fn in PACKS.items():
        a, b, a2 = fn(0.4), fn(1.3), fn(0.4)
        diff = sum(abs(x - y) for x, y in
                   zip(a.resize((54, 96)).tobytes(),
                       b.resize((54, 96)).tobytes())) / (54 * 96 * 3)
        colors = len(a.resize((108, 192)).getcolors(108 * 192) or [])
        add(f"demo_{pid}",
            a.size == (540, 960) and _hash(a) == _hash(a2) and diff > 1.5
            and colors > 40,
            f"{a.size[0]}x{a.size[1]}, determinístico, movimento "
            f"médio {diff:.2f}, ~{colors} cores (amostra)")
    return checks


def format_report(checks):
    return "\n".join(f"{'OK  ' if c['ok'] else 'FAIL'} {n}: {c['detalhe']}"
                     for n, c in checks.items())


if __name__ == "__main__":
    checks = run_qa()
    print(format_report(checks))
    raise SystemExit(0 if all(c["ok"] for c in checks.values()) else 1)
