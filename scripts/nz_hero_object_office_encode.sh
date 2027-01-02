#!/usr/bin/env bash
# Reuse exact already captured frames from native check; no duplicate WebGL/Canvas render.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
python3 - <<'PY'
import hashlib,json
from pathlib import Path
r=json.loads(Path('gateway-out/receipt.json').read_text())
assert r['motor']=='reel-skills-hero-object-doc' and r['frames']==480
frames=sorted(Path('hero-object-frames').glob('f*.jpg'))
assert [p.name for p in frames]==[f'f{i:04d}.jpg' for i in range(480)]
assert all(p.is_file() and not p.is_symlink() for p in frames)
hh=[hashlib.sha256(p.read_bytes()).hexdigest() for p in frames]
assert len(set(hh))==480
assert hashlib.sha256('\n'.join(hh).encode()).hexdigest()==r['check_nativo_browser']['source_frame_list_sha256']
PY
# Use the identical pre-encode conversion for every source gate and the encoder.
SRC_FILTER="scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE"
ffmpeg -v error -framerate 60 -i hero-object-frames/f%04d.jpg -vf "$SRC_FILTER" -an -f framemd5 gateway-out/hero-source-decoded.md5
ffmpeg -hide_banner -nostats -framerate 60 -i hero-object-frames/f%04d.jpg -vf "$SRC_FILTER,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>gateway-out/hero-source-full.log
ffmpeg -hide_banner -nostats -framerate 60 -i hero-object-frames/f%04d.jpg -vf "$SRC_FILTER,scale=180:320:flags=area,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>gateway-out/hero-source-scaled.log
# Fail before encoding if the converted source frames or either source motion gate fails.
PYTHONPATH=scripts python3 - <<'PY_GATE'
from pathlib import Path
import json
from nz_hero_object_decoded_qa import verify_source_gates
q=verify_source_gates(Path('gateway-out').absolute())
print(json.dumps(q))
PY_GATE
ffmpeg -v error -y -framerate 60 -i hero-object-frames/f%04d.jpg -vf "$SRC_FILTER" -an -c:v libx264 -crf 18 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/candidate.mp4
if (( $(stat -c%s unified-work/candidate.mp4) > 5000000 )); then
ffmpeg -v error -y -framerate 60 -i hero-object-frames/f%04d.jpg -vf "$SRC_FILTER" -an -c:v libx264 -crf 21 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/candidate.mp4
fi
