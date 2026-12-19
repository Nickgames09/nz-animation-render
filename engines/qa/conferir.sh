#!/usr/bin/env bash
# NZ proprio: confere MP4s baixados dos artefatos (ffprobe + folhas de contato).
set -euo pipefail
dir="${1:-.}"; mkdir -p "$dir/qa"
for mp4 in "$dir"/*.mp4; do
  [ -e "$mp4" ] || { echo "nenhum mp4 em $dir"; exit 1; }
  name="$(basename "$mp4" .mp4)"
  echo "== $name"
  ffprobe -v error -show_entries stream=width,height,r_frame_rate,codec_name -show_entries format=duration,size -of default=noprint_wrappers=1 "$mp4"
  ffmpeg -v error -y -i "$mp4" -vf "fps=1/3,scale=270:480,tile=6x1" -frames:v 1 "$dir/qa/$name-contato.png"
  ffmpeg -v error -y -i "$mp4" -vf "fps=2,scale=180:320,tile=9x4" -frames:v 1 "$dir/qa/$name-denso.png"
done
echo "folhas em $dir/qa"
