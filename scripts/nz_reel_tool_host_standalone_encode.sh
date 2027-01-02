#!/usr/bin/env bash
# Encode exact captured native JPEGs once; no duplicate raster or interpolation.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
PYTHONPATH=scripts python3 - <<'PY'
import json
from pathlib import Path
from nz_reel_tool_host_standalone_qa import validate_identity,verify_capture
o=Path('standalone-out');r=json.loads((o/'receipt.json').read_text());validate_identity(r);verify_capture(o,r)
PY
VF='scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
SRC=tool-host-frames/f%04d.jpg
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF,freezedetect=n=-60dB:d=0.65,blackdetect=d=0.15:pix_th=0.1" -an -f null - 2>standalone-out/host-source-full-gate.log
if grep -Eq 'freeze_start|black_start' standalone-out/host-source-full-gate.log;then exit 1;fi
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF,scale=180:320:flags=area,freezedetect=n=-60dB:d=0.65,blackdetect=d=0.15:pix_th=0.1" -an -f null - 2>standalone-out/host-source-scaled-gate.log
if grep -Eq 'freeze_start|black_start' standalone-out/host-source-scaled-gate.log;then exit 1;fi
ffmpeg -v error -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF" -an -fps_mode passthrough -f framemd5 standalone-out/host-source-decoded.md5
PYTHONPATH=scripts python3 - <<'PY'
import json
from pathlib import Path
from nz_reel_tool_host_standalone_qa import source_evidence,validate_identity
o=Path('standalone-out');p=o/'receipt.json';r=json.loads(p.read_bytes());validate_identity(r);r['source_evidence']=source_evidence(o,r);p.write_text(json.dumps(r,indent=2)+'\n')
PY
ffmpeg -v error -y -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF" -an -c:v libx264 -crf 18 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/candidate.mp4
if (( $(stat -c%s unified-work/candidate.mp4) > 5000000 ));then
 ffmpeg -v error -y -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF" -an -c:v libx264 -crf 21 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/candidate.mp4
fi
