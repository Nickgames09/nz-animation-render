#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "$(pwd -P)" = "${GITHUB_WORKSPACE:?}"
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
python3 scripts/nz_kinetic_quote_office_qa.py pre-render
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq --no-install-recommends ffmpeg
fi
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null
export CHROME="$(command -v google-chrome)"
(
 cd kinetic-quote-stage
 test ! -e out/frames && test ! -e out/NZ-Um-Plano-Kinetic-Quote-Cloud.mp4
 node render.mjs 2>&1 | tee out/render.log
 test "$(find out/frames -maxdepth 1 -type f -name 'f*.png' | wc -l)" = 576
 V=out/NZ-Um-Plano-Kinetic-Quote-Cloud.mp4
 FILTER='scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p'
 ffmpeg -v error -nostdin -xerror -framerate 60 -i out/frames/f%04d.png -frames:v 576 -vf "$FILTER" -an -fps_mode passthrough -f framemd5 out/source-decoded.md5
 ffmpeg -v error -nostdin -xerror -framerate 60 -i out/frames/f%04d.png -frames:v 576 -an -vf "$FILTER,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709" -c:v libx264 -preset fast -crf 21 -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$V"
 ffprobe -v error -show_streams -of json "$V" > out/ffprobe.json
 ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=best_effort_timestamp_time -of json "$V" > out/pts.json
 ffmpeg -v error -nostdin -xerror -i "$V" -map 0:v -an -f framemd5 out/decoded.md5
 ffmpeg -hide_banner -nostdin -xerror -i "$V" -vf 'scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98' -an -f null - 2>out/quality.log
 python3 qa.py
)
python3 scripts/nz_kinetic_quote_office_qa.py finish
