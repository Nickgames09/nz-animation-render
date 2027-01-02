#!/usr/bin/env bash
# Reuse exact already captured frames from native check; no duplicate WebGL/Canvas render.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
python3 -c "import sys;sys.path.insert(0,'scripts');import json;from nz_minimalistic_standalone import native_evidence,identity;identity();native_evidence(json.load(open('standalone-out/receipt.json')))"
python3 - <<'PY'
import hashlib,json
from pathlib import Path
r=json.loads(Path('standalone-out/receipt.json').read_text())
assert r['motor']=='minimalistic-graphics' and r['frames']==360
frames=sorted(Path('minimalistic-frames').glob('f*.jpg'))
assert [p.name for p in frames]==[f'f{i:04d}.jpg' for i in range(360)]
assert all(p.is_file() and not p.is_symlink() for p in frames)
hh=[hashlib.sha256(p.read_bytes()).hexdigest() for p in frames]
assert len(set(hh))==360
assert hashlib.sha256('\n'.join(hh).encode()).hexdigest()==r['native']['source_frame_list_sha256']
PY
VF='scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
SRC=minimalistic-frames/f%04d.jpg
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 360 -vf "$VF,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>standalone-out/minimalistic-source-full-gate.log
if grep -Eq 'freeze_start|black_start' standalone-out/minimalistic-source-full-gate.log; then exit 1; fi
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 360 -vf "$VF,scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98" -an -f null - 2>standalone-out/minimalistic-source-gate.log
if grep -Eq 'freeze_start|black_start' standalone-out/minimalistic-source-gate.log; then exit 1; fi
ffmpeg -v error -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 360 -vf "$VF" -an -fps_mode passthrough -f framemd5 standalone-out/minimalistic-source-decoded.md5
PYTHONPATH=scripts python3 - <<'PY_SOURCE'
import json
from pathlib import Path
from nz_minimalistic_standalone_qa import source_evidence,validate_identity
o=Path('standalone-out');p=o/'receipt.json';r=json.loads(p.read_bytes())
validate_identity(r)
r['source_evidence']=source_evidence(o,r)
p.write_text(json.dumps(r,indent=2)+'\n')
PY_SOURCE
ffmpeg -v error -y -framerate 60 -i minimalistic-frames/f%04d.jpg -vf "$VF" -an -c:v libx264 -crf 18 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/candidate.mp4
if (( $(stat -c%s unified-work/candidate.mp4) > 5000000 )); then
ffmpeg -v error -y -framerate 60 -i minimalistic-frames/f%04d.jpg -vf "$VF" -an -c:v libx264 -crf 21 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr unified-work/candidate.mp4
fi
