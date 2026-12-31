#!/usr/bin/env bash
# Bloqueio de QA do Toon-POV fixado: preservar o exit da CLI e exigir os três resultados.
set -euo pipefail
if (( $# < 2 )); then
  echo "uso: bash scripts/nz-toon-pov-qa.sh LOG COMANDO [ARG...]" >&2
  exit 2
fi
log=$1
shift
mkdir -p -- "$(dirname -- "$log")"
if "$@" 2>&1 | tee "$log"; then
  :
else
  rc=$?
  echo "QA REPROVADO: check/tee retornou $rc; ver $log" >&2
  exit "$rc"
fi
# Um relatório incompleto, contraditório ou desconhecido também bloqueia a entrega.
python3 - "$log" <<'PY'
import re
import sys
from pathlib import Path

lines = Path(sys.argv[1]).read_text(encoding="utf-8").splitlines()
expected = {
    "text": r"text: PASS \([0-9]+ samples\)",
    "layout": r"layout: PASS \([0-9]+ samples, [0-9]+ shots\)",
    "deterministic": r"deterministic: true \(largest block difference [0-9]+\.[0-9]+/255\)",
}
for name, pattern in expected.items():
    matches = [line.strip() for line in lines if line.strip().startswith(name + ":")]
    if len(matches) != 1 or not re.fullmatch(pattern, matches[0]):
        sys.exit(f"QA REPROVADO: {name} sem PASS inequívoco; ver {sys.argv[1]}")
print("QA TECNICO PASS: texto, layout e determinismo.")
PY
