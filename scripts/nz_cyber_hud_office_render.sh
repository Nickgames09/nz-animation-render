#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "$(pwd -P)" = "${GITHUB_WORKSPACE:?}"
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
python3 scripts/nz_cyber_hud_office_qa.py pre-render
export CHROME="$(command -v google-chrome)"
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -qq -y --no-install-recommends ffmpeg
fi
command -v ffmpeg >/dev/null; command -v ffprobe >/dev/null
(
 cd cyber-hud-stage
 trap 'for f in out/*.json out/*.log out/*.md5; do if test -f "$f"; then cp "$f" ../gateway-out/cyber-diag-$(basename "$f"); fi; done' EXIT
 node render.mjs reel-skills-cyber-hud
 test "$(find out/frames -maxdepth 1 -type f -name 'f*.jpg' | wc -l)" = 540
 V='scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p'
 G='freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10'
 ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i out/frames/f%04d.jpg -frames:v 540 -vf "$V,$G" -an -f null - 2>out/source-quality.log
 if grep -qE 'freeze_start|black_start' out/source-quality.log; then exit 1; fi
 ffmpeg -v error -nostdin -xerror -framerate 60 -i out/frames/f%04d.jpg -frames:v 540 -vf "$V" -an -fps_mode passthrough -f framemd5 out/source-decoded.md5
 ffmpeg -v error -nostdin -xerror -framerate 60 -i out/frames/f%04d.jpg -frames:v 540 -an -vf "$V,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709" -c:v libx264 -preset fast -crf 21 -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart out/master.mp4
 ffmpeg -v error -nostdin -xerror -i out/master.mp4 -an -c:v libx264 -preset fast -crf 23 -maxrate 2700k -bufsize 2700k -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart out/review.mp4
 test "$(stat -c %s out/review.mp4)" -le 5242880
 for f in master review; do
  ffmpeg -hide_banner -nostdin -xerror -i "out/$f.mp4" -vf "$G" -an -f null - 2>"out/$f-quality.log"
  if grep -qE 'freeze_start|black_start' "out/$f-quality.log"; then exit 1; fi
  ffprobe -v error -show_streams -show_format -of json "out/$f.mp4" > "out/$f-probe.json"
  ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=best_effort_timestamp_time -of json "out/$f.mp4" > "out/$f-pts.json"
  ffmpeg -v error -nostdin -xerror -i "out/$f.mp4" -map 0:v -an -f framemd5 "out/$f-decoded.md5"
 done
 ffmpeg -v error -nostdin -xerror -i out/review.mp4 -vf "fps=1,scale=192:341,tile=4x3" -frames:v 1 out/sheet.jpg
 python3 qa.py .
)
python3 scripts/nz_cyber_hud_office_qa.py finish
