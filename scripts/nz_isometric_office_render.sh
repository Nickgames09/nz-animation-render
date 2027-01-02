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
(
 cd isometric-stage
 node render.mjs
 node check_motion.cjs out/motion.json out/motion-physical-receipt.json
 NZ_PHYSICS_DIR="$PWD" python3 check_plan.py out/motion.json out/physics-receipt.json
 test "$(find out/frames -maxdepth 1 -name 'f*.png' | wc -l)" = 540
 ffmpeg -v error -nostdin -xerror -framerate 60 -i out/frames/f%04d.png -frames:v 540 -vf "scale=720:1280:out_color_matrix=bt709:out_range=tv,format=yuv420p" -an -c:v libx264 -crf 19 -maxrate 3200k -bufsize 6400k -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart out/review.mp4
 ffprobe -v error -show_streams -show_format -of json out/review.mp4 >out/ffprobe.json
 ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=best_effort_timestamp_time -of json out/review.mp4 >out/pts.json
 ffmpeg -v error -nostdin -xerror -i out/review.mp4 -an -f framemd5 out/decoded.md5
 ffmpeg -v error -nostdin -xerror -i out/review.mp4 -vf "fps=1,scale=216:384,tile=3x3" -frames:v 1 out/contact.jpg
 ffmpeg -hide_banner -nostdin -xerror -i out/review.mp4 -vf "freezedetect=n=-50dB:d=0.8,blackdetect=d=0.25:pix_th=0.10" -an -f null - 2>out/quality.log
 if grep -qE 'freeze_start|black_start' out/quality.log; then exit 1; fi
 ffmpeg -hide_banner -nostdin -xerror -i out/review.mp4 -vf "freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>out/strict-quality.log
 if grep -qE 'freeze_start|black_start' out/strict-quality.log; then exit 1; fi
)
python3 scripts/nz_isometric_office_qa.py finish
