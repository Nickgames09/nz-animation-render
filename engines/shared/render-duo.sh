#!/usr/bin/env bash
set -euo pipefail
node "$(dirname "$0")/render-duo.mjs" "${1:?pasta do laboratório v10}" |
ffmpeg -n -v error -f image2pipe -framerate 30 -i - -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -threads 4 -crf 17 -g 60 -preset fast -colorspace bt709 -color_range tv -color_trc bt709 -color_primaries bt709 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -movflags +faststart "${2:?MP4 de prova visual}"
