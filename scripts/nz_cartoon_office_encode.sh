#!/usr/bin/env bash
# Actual hosted runner only, one capture session, no dependency/bootstrap fallback.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "${GITHUB_RUN_ATTEMPT:-1}" = 1
command -v ffmpeg >/dev/null; command -v ffprobe >/dev/null
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
python3 scripts/nz_cartoon_office_qa.py preflight
mkdir -p unified-work
# Exact proven fish-office conversion path: JPEG full BT.601/sRGB -> BT.709 TV YUV420p. Explicit format/range prevents double compression of range.
VF='scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i cartoon-frames/f%04d.jpg -frames:v 576 -vf "$VF,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98" -an -f null - 2>gateway-out/cartoon-source-quality.log
if grep -Eq 'freeze_start|black_start' gateway-out/cartoon-source-quality.log;then exit 1;fi
ffmpeg -v error -nostdin -xerror -y -framerate 60 -i cartoon-frames/f%04d.jpg -frames:v 576 -vf "$VF" -an -c:v libx264 -crf 16 -preset veryfast -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/cartoon-master.mp4
ffmpeg -v error -nostdin -xerror -y -i unified-work/cartoon-master.mp4 -frames:v 576 -an -c:v libx264 -crf 21 -maxrate 3000k -bufsize 3000k -preset veryfast -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/cartoon-review-candidate.mp4
python3 scripts/nz_cartoon_office_qa.py finish
