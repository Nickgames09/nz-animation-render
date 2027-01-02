#!/usr/bin/env bash
set -euo pipefail
test "$GITHUB_ACTIONS" = true
test "$RUNNER_ENVIRONMENT" = github-hosted
test "$GITHUB_REPOSITORY" = Nickgames09/nz-animation-render
VF='scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
for k in full scaled; do
  F="$VF"; if test "$k" = scaled; then F="$F,scale=180:320"; fi
  ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i out/frames/f%04d.jpg -frames:v 540 -vf "$F,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98" -an -f null - 2>"out/source-$k.log"
  if grep -Eq 'freeze_start|black_start' "out/source-$k.log"; then exit 1; fi
done
ffmpeg -v error -nostdin -xerror -framerate 60 -i out/frames/f%04d.jpg -frames:v 540 -vf "$VF" -an -fps_mode passthrough -f framemd5 out/source.md5
python3 qa.py source
ffmpeg -v error -framerate 60 -i out/frames/f%04d.jpg -frames:v 540 -vf "$VF" -an -c:v libx264 -crf 18 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr out/candidate.mp4
python3 qa.py qa
