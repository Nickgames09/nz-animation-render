#!/usr/bin/env bash
# Source only: extract the policy functions, substitute the encoder with sparse
# synthetic bytes. Never call FFmpeg, Chrome, the original runner or actions.
set -euo pipefail
cd "$(dirname "$0")"
SCRIPT="$PWD/nz_boil_line_office_encode.sh"
ROOT_TEST="$(mktemp -d)"
trap 'rm -rf "$ROOT_TEST"' EXIT
source <(sed -n '/^inspect_candidate() {/,/^encode_bounded$/p' "$SCRIPT" | sed '$d')
SIZE_LIMIT=5000000
SIZE_LOG=gateway-out/boil-line-encode-size.log
FINAL_CANDIDATE=unified-work/candidate.mp4
run_case() (
 local label="$1" expected="$2"; shift 2
 mkdir -p "$ROOT_TEST/$label"/{gateway-out,unified-work}
 cd "$ROOT_TEST/$label"
 local mode="$1";shift
 sizes=("$@");attempts=0;hashchecks=0
 verify_native_frame_hashes() {
  hashchecks=$((hashchecks+1))
  if [[ "$mode" = mutate && "$hashchecks" -gt 1 ]]; then return 2; fi
  return 0
 }
 encode_candidate() {
  local crf="$1" out="$2" n="${sizes[$attempts]:-0}"
  printf '%s\n' "$crf" >> attempted.txt
  attempts=$((attempts+1))
  case "$mode" in
   missing) return 0;;
   symlink) ln -s absent "$out"; return 0;;
   error) return 2;;
  esac
  truncate -s "$n" "$out" # sparse synthetic bytes, not media
 }
 rc=0;encode_bounded || rc=$?
 test "$rc" = "$expected"
 case "$label" in
  within_limit) test "$attempts" = 1;test "$(stat -c %s "$FINAL_CANDIDATE")" = 5000000;grep -q 'selected_crf=16' "$SIZE_LOG";;
  fallback) test "$attempts" = 2;test "$hashchecks" = 3;test "$(stat -c %s "$FINAL_CANDIDATE")" = 4800000;grep -q 'crf=16 bytes=5200000 type=regular file symlink=false' "$SIZE_LOG";grep -q 'selected_crf=18' "$SIZE_LOG";test ! -e unified-work/.boil-line-crf-16.mp4;;
  max_attempts) test "$attempts" = 4;test ! -e "$FINAL_CANDIDATE";test "$(find unified-work -type f | wc -l)" = 0;grep -q 'all four bounded CRF attempts' "$SIZE_LOG";;
  bad_type) test "$attempts" = 1;test ! -e "$FINAL_CANDIDATE";grep -q 'symlink=true' "$SIZE_LOG";;
  missing) test "$attempts" = 1;test ! -e "$FINAL_CANDIDATE";grep -q 'type=missing' "$SIZE_LOG";;
  encoder_error) test "$attempts" = 1;test ! -e "$FINAL_CANDIDATE";;
  input_mutated) test "$attempts" = 1;test ! -e "$FINAL_CANDIDATE";;
 esac
 printf '%s PASS (rc=%s attempts=%s hashchecks=%s)\n' "$label" "$rc" "$attempts" "$hashchecks"
)
run_case within_limit 0 normal 5000000
run_case fallback 0 normal 5200000 4800000
run_case max_attempts 1 normal 6000000 5800000 5400000 5100000
run_case bad_type 2 symlink
run_case missing 2 missing
run_case encoder_error 2 error
run_case input_mutated 2 mutate 5200000 4800000
# Existing quality gate remains outside the loop, historical 0.65 retained.
grep -q 'freezedetect=n=-50dB:d=0.5' "$SCRIPT"
grep -q 'freezedetect=n=-50dB:d=0.65' "$SCRIPT"
test "$(grep -c '^encode_bounded$' "$SCRIPT")" = 1
echo 'Bounded encode policy: source-only 7/7 PASS, historical+strict filters retained.'
