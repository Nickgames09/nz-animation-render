#!/usr/bin/env bash
# Opt-in for noninteractive commands with verbose, disposable stdout.
if [[ $# -eq 0 ]]; then
  printf 'Usage: bash %s COMMAND [ARG ...]\n' "$0" >&2
  exit 2
fi
log_dir=$(umask 077; mktemp -d "${TMPDIR:-/tmp}/nz-compact.XXXXXXXX") || exit 1
out="$log_dir/stdout.log"
err="$log_dir/stderr.log"
"$@" >"$out" 2>"$err"
rc=$?
printf '[NZ] exit=%s; full logs: %s\n' "$rc" "$log_dir" >&2
if [[ ${NZ_COMPACT_FULL:-0} == 1 ]]; then
  cat "$out"
  cat "$err" >&2
  exit "$rc"
fi
# Bound both line count and bytes, including unusually long lines.
preview() {
  local file=$1 label=$2 lines=$3
  printf '[NZ] %s: %s lines, %s bytes; tail preview:\n' "$label" "$(wc -l <"$file")" "$(wc -c <"$file")"
  tail -n "$lines" "$file" | tail -c 4096
  printf '\n'
  printf '[NZ] diagnostic preview (last 20 matches, up to 4096 bytes):\n'
  LC_ALL=C grep -Ein 'error|warn(ing)?|fail(ed|ure)?|fatal|exception|panic|traceback|erro|aviso|falha' "$file" | tail -n 20 | tail -c 4096
  printf '\n'
}
preview "$out" stdout 10
if [[ -s "$err" ]]; then
  preview "$err" stderr 20 >&2
fi
printf '[NZ] previews may omit diagnostics; inspect full logs as needed.\n' >&2
exit "$rc"
