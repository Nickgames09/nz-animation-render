#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "$(pwd -P)" = "${GITHUB_WORKSPACE:?}"
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
python3 scripts/nz_isometric_office_qa.py pre-render
export CHROME="$(command -v google-chrome)" PYTHONDONTWRITEBYTECODE=1
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq --no-install-recommends ffmpeg
fi
command -v ffmpeg >/dev/null; command -v ffprobe >/dev/null
ROOT="$(pwd -P)"
# Retain only allowlisted technical diagnostics on a failed export; never copy media
# or turn a failed gate into success. Gate names are constants, never request inputs.
record_failure() {
 local rc="$1" gate="$2" n src dest
 printf 'Isometric export failed at gate %s (exit %s)\n' "$gate" "$rc" >&2
 for n in quality.log strict-quality.log frames.json determinism.json ffprobe.json pts.json decoded.md5 motion-physical-receipt.json physics-receipt.json; do
   src="$ROOT/isometric-stage/out/$n"; dest="$ROOT/gateway-out/isometric-failed-$n"
   if test -f "$src" && test ! -L "$src" && test "$(stat -c %s "$src")" -le 10485760 && test ! -e "$dest" && test ! -L "$dest"; then
     cp -- "$src" "$dest" || true
     if [[ "$n" = quality.log || "$n" = strict-quality.log ]]; then
       grep -E 'freeze_(start|end|duration):|black_(start|end|duration):' "$src" >&2 || true
     fi
   fi
 done
 return 0
}
(
 gate=enter_stage
 trap 'rc=$?; if (( rc != 0 )); then record_failure "$rc" "$gate" || true; fi; exit "$rc"' EXIT
 cd isometric-stage
 gate=native_render
 node render.mjs
 gate=actual_motion
 node check_motion.cjs out/motion.json out/motion-physical-receipt.json
 gate=physics_gate
 NZ_PHYSICS_DIR="$PWD" python3 check_plan.py out/motion.json out/physics-receipt.json
 gate=native_count
 test "$(find out/frames -maxdepth 1 -name 'f*.png' | wc -l)" = 540
 gate=encode_review
 ffmpeg -v error -nostdin -xerror -framerate 60 -i out/frames/f%04d.png -frames:v 540 -vf "scale=720:1280:out_color_matrix=bt709:out_range=tv,format=yuv420p" -an -c:v libx264 -crf 19 -maxrate 3200k -bufsize 6400k -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart out/review.mp4
 gate=probe_review
 ffprobe -v error -show_streams -show_format -of json out/review.mp4 >out/ffprobe.json
 gate=pts_review
 ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=best_effort_timestamp_time -of json out/review.mp4 >out/pts.json
 gate=decoded_hashes
 ffmpeg -v error -nostdin -xerror -i out/review.mp4 -an -f framemd5 out/decoded.md5
 gate=contact_sheet
 ffmpeg -v error -nostdin -xerror -i out/review.mp4 -vf "fps=1,scale=216:384,tile=3x3" -frames:v 1 out/contact.jpg
 gate=historic_filter
 ffmpeg -hide_banner -nostdin -xerror -i out/review.mp4 -vf "freezedetect=n=-50dB:d=0.8,blackdetect=d=0.25:pix_th=0.10" -an -f null - 2>out/quality.log
 gate=historic_alert
 if grep -qE 'freeze_start|black_start' out/quality.log; then exit 1; fi
 gate=strict_filter
 ffmpeg -hide_banner -nostdin -xerror -i out/review.mp4 -vf "freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>out/strict-quality.log
 gate=strict_alert
 if grep -qE 'freeze_start|black_start' out/strict-quality.log; then exit 1; fi
)
if python3 scripts/nz_isometric_office_qa.py finish; then
 :
else
 rc=$?
 record_failure "$rc" final_receipt || true
 exit "$rc"
fi
