#!/usr/bin/env bash
# Runner-only encode from exact JPEGs already captured, no second raster render.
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
assert r['motor']=='reel-skills-blueprint' and r['frames']==576
frames=sorted(Path('blueprint-frames').iterdir())
assert [p.name for p in frames]==[f'f{i:04d}.jpg' for i in range(576)] and all(p.is_file() and not p.is_symlink() for p in frames)
hh=[hashlib.sha256(p.read_bytes()).hexdigest() for p in frames]
assert len(set(hh))==576 and hashlib.sha256('\n'.join(hh).encode()).hexdigest()==r['check_nativo_browser']['source_frame_list_sha256']
PY
VF="scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE"
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i blueprint-frames/f%04d.jpg -frames:v 576 -vf "$VF,scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pic_th=0.98" -an -f null - 2>gateway-out/blueprint-source-gate.log
if grep -qE 'freeze_start|black_start' gateway-out/blueprint-source-gate.log;then exit 1;fi
ffmpeg -v error -nostdin -xerror -framerate 60 -i blueprint-frames/f%04d.jpg -frames:v 576 -vf "$VF" -an -fps_mode passthrough -f framemd5 gateway-out/blueprint-source-decoded.md5
python3 - <<'PY'
from pathlib import Path
h=[l.rsplit(',',1)[-1].strip() for l in Path('gateway-out/blueprint-source-decoded.md5').read_text().splitlines() if l and not l.startswith('#')]
assert len(h)==len(set(h))==576
PY
ffmpeg -v error -nostdin -xerror -y -framerate 60 -i blueprint-frames/f%04d.jpg -frames:v 576 -vf "$VF" -an -c:v libx264 -crf 16 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/candidate.mp4

# Keep the original retained Blueprint 0.65 s filter in addition to the office strict 0.5 s gate.
ffmpeg -hide_banner -nostdin -xerror -i unified-work/candidate.mp4 -vf 'scale=180:320,freezedetect=n=-50dB:d=0.65,blackdetect=d=0.15:pic_th=0.98' -an -f null - 2>gateway-out/blueprint-historical-gate.log
if grep -qE 'freeze_start|black_start' gateway-out/blueprint-historical-gate.log; then grep -E 'freeze_(start|duration|end):|black_(start|duration|end):' gateway-out/blueprint-historical-gate.log; exit 1; fi
