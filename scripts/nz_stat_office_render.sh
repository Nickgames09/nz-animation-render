#!/usr/bin/env bash
# The verified Canvas renderer and original BT.709 encoding path, runner only.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
python3 scripts/nz_stat_office_qa.py ready-render
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq --no-install-recommends ffmpeg
fi
export CHROME="$(command -v google-chrome)"
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
ROOT="$(pwd)"
(
 cd stat-reveal-render-work
 npm ci --ignore-scripts --no-audit --no-fund
 python3 "$ROOT/scripts/nz_stat_office_qa.py" ready-render
 mkdir -p out
 trap 'for f in out/*.json out/*.log out/*.md5; do if test -f "$f"; then cp "$f" ../gateway-out/stat-diag-$(basename "$f"); fi; done' EXIT
 node render.mjs 2>&1 | tee out/render.log
 test "$(find out/frames -maxdepth 1 -type f -name 'f*.png' | wc -l)" = 576
 echo 'Stat Reveal source filter'
 ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i out/frames/f%04d.png -frames:v 576 -vf "scale=720:1280:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>out/source-quality.log
 if grep -qE 'freeze_start|black_start' out/source-quality.log; then grep -E 'freeze_start|black_start' out/source-quality.log;exit 1;fi
 echo 'Stat Reveal master encode'
 ffmpeg -v error -nostdin -xerror -y -framerate 60 -i out/frames/f%04d.png -frames:v 576 -an -vf "scale=720:1280:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709" -c:v libx264 -preset fast -crf 21 -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart out/master.mp4
 echo 'Stat Reveal review encode'
 ffmpeg -v error -nostdin -xerror -y -i out/master.mp4 -an -c:v libx264 -preset fast -crf 23 -maxrate 2700k -bufsize 2700k -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart out/review.mp4
 test "$(stat -c %s out/review.mp4)" -le 4718592
 for f in master review; do
   ffprobe -v error -show_streams -show_format -of json "out/$f.mp4" > "out/$f-probe.json"
   ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=best_effort_timestamp_time -of json "out/$f.mp4" > "out/$f-pts.json"
   ffmpeg -v error -nostdin -xerror -i "out/$f.mp4" -map 0:v -an -f framemd5 "out/$f-decoded.md5"
 done
 ffmpeg -v error -nostdin -xerror -framerate 60 -i out/frames/f%04d.png -frames:v 576 -vf "scale=720:1280:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p" -an -fps_mode passthrough -f framemd5 out/source-decoded.md5
 ffmpeg -v error -y -i out/review.mp4 -vf "fps=1,scale=192:341,tile=4x3" -frames:v 1 out/sheet.jpg
 ffmpeg -hide_banner -nostdin -xerror -i out/master.mp4 -vf "freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>out/master-quality.log
 if grep -qE 'freeze_start|black_start' out/master-quality.log;then grep -E 'freeze_start|black_start' out/master-quality.log;exit 1;fi
 ffmpeg -hide_banner -nostdin -xerror -i out/review.mp4 -vf "freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>out/quality.log
 if grep -qE 'freeze_start|black_start' out/quality.log;then grep -E 'freeze_start|black_start' out/quality.log;exit 1;fi
 cp out/review-probe.json out/ffprobe.json
 cp out/review-pts.json out/pts.json
 cp out/review-decoded.md5 out/decoded.md5
 python3 "$ROOT/scripts/nz_stat_export_qa.py" "$ROOT/gateway-out/receipt.json"
)
python3 scripts/nz_stat_office_qa.py finish
