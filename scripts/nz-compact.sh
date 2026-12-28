#!/usr/bin/env bash
# Opt-in for noninteractive commands with verbose, disposable stdout.
if [[ $# -eq 0 ]]; then
  printf 'Usage: bash %s COMMAND [ARG ...]\n' "$0" >&2
  exit 2
fi
log_dir=$(umask 077; mktemp -d "${TMPDIR:-/tmp}/nz-compact.XXXXXXXX") || exit 1
out="$log_dir/stdout.log"
err="$log_dir/stderr.log"

# Never eval arguments; capture and return the underlying command status.
"$@" >"$out" 2>"$err"
rc=$?

printf '[NZ] exit=%s; full logs: %s\n' "$rc" "$log_dir" >&2
if [[ "$rc" -ne 0 ]]; then
  cat "$out"
else
  printf '[NZ] stdout: %s lines; tail (10):\n' "$(wc -l <"$out")"
  tail -n 10 "$out"
  # Also surface conventional diagnostic words outside the tail.
  grep -Ein 'error|warn(ing)?|fail(ed|ure)?|fatal|exception|panic|traceback|erro|aviso|falha' "$out" || :
fi
cat "$err" >&2
exit "$rc"
