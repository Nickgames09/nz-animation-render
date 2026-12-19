#!/usr/bin/env python3
"""Valida o pacote sem executar ferramenta de terceiro (so stdlib):
arquivos esperados, sintaxe dos scripts proprios, roteiros e registro CC0.
Uso: python scripts/validar_pacote.py [pasta-do-pacote]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comum import ler_roteiro  # noqa: E402
from registrar_audio_cc0 import validar_entrada  # noqa: E402

ESPERADOS = [
    "README.md", "AUDITORIA-LICENCAS.md", "AUDIO-CC0.md",
    ".github/workflows/nz-pipeline-tts-test.yml",
    "roteiros/lumi.txt", "roteiros/curiosidade.txt",
    "requirements/kokoro.txt", "requirements/piper.txt",
    "requirements/qwen.txt", "requirements/analise.txt",
    "scripts/synth_kokoro.py", "scripts/synth_piper.py",
    "scripts/synth_qwen.py", "scripts/align_faster_whisper.py",
    "scripts/visemes.py", "scripts/loudness.py",
    "scripts/analisar_todos.py", "scripts/qa_report.py",
    "scripts/registrar_audio_cc0.py", "audio-cc0/registro.json",
]


def main() -> int:
    raiz = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent.parent
    erros = []
    for relativo in ESPERADOS:
        if not (raiz / relativo).exists():
            erros.append(f"faltando: {relativo}")
    for script in sorted((raiz / "scripts").glob("*.py")):
        try:
            compile(script.read_text(encoding="utf-8"), str(script), "exec")
        except SyntaxError as exc:
            erros.append(f"sintaxe: {script.name}: {exc}")
    for nome in ("lumi", "curiosidade"):
        texto = ler_roteiro(raiz / "roteiros" / f"{nome}.txt")
        palavras = len(texto.split())
        print(f"roteiro {nome}: {palavras} palavras (~{palavras / 2.5:.0f}s)")
        if not 40 <= palavras <= 120:
            erros.append(f"roteiro {nome} fora de 40-120 palavras")
    registro = json.loads(
        (raiz / "audio-cc0/registro.json").read_text(encoding="utf-8"))
    for entrada in registro:
        erros += [f"registro {entrada.get('arquivo')}: {e}"
                  for e in validar_entrada(entrada)]
    workflow = (raiz / ".github/workflows/nz-pipeline-tts-test.yml")
    if workflow.exists() and "\t" in workflow.read_text(encoding="utf-8"):
        erros.append("workflow contem TAB (YAML invalido)")
    if erros:
        print("\n".join("ERRO " + e for e in erros), file=sys.stderr)
        return 1
    print("pacote OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
