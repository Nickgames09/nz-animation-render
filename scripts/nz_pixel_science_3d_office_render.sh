#!/usr/bin/env bash
# Existing native JPEGs only; no second scene capture or quality-triggered retry.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
 sudo apt-get update -qq
 sudo apt-get install -y -qq --no-install-recommends ffmpeg
fi
mkdir unified-work
python3 - <<'PY'
import hashlib,json
from pathlib import Path
r=json.loads(Path('gateway-out/receipt.json').read_bytes());f=sorted(Path('pixel-science-3d-stage/out/frames').iterdir())
assert hashlib.sha256(Path('gateway-out/pixel-science-3d-source-roi.json').read_bytes()).hexdigest()==r['check_nativo_browser']['source_roi_sha256']
assert r['motor']=='reel-skills-pixel-science-3d' and [p.name for p in f]==[f'f{i:04d}.jpg' for i in range(540)] and all(p.is_file() and not p.is_symlink() for p in f)
h=[hashlib.sha256(p.read_bytes()).hexdigest() for p in f];assert len(set(h))==540 and hashlib.sha256('\n'.join(h).encode()).hexdigest()==r['check_nativo_browser']['source_frame_list_sha256']
PY
VF="scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE"
SRC=pixel-science-3d-stage/out/frames/f%04d.jpg
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>gateway-out/pixel-science-3d-source-full-gate.log
if grep -Eq 'freeze_start|black_start' gateway-out/pixel-science-3d-source-full-gate.log; then exit 1; fi
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF,scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>gateway-out/pixel-science-3d-source-gate.log
if grep -Eq 'freeze_start|black_start' gateway-out/pixel-science-3d-source-gate.log; then exit 1; fi
ffmpeg -v error -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF" -an -fps_mode passthrough -f framemd5 gateway-out/pixel-science-3d-source-decoded.md5
for crf in 21 23 25; do
 out=unified-work/candidate-$crf.mp4
 ffmpeg -v error -nostdin -xerror -n -framerate 60 -i "$SRC" -frames:v 540 -an -vf "$VF" -c:v libx264 -preset fast -crf "$crf" -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart+write_colr "$out"
 test -f "$out" && test ! -L "$out"
 bytes="$(stat -c %s "$out")"; printf 'crf=%s bytes=%s\n' "$crf" "$bytes" | tee -a gateway-out/pixel-science-3d-encode-size.log
 if (( bytes > 0 && bytes <= 5000000 ));then mv -T "$out" unified-work/candidate.mp4;break;fi
 test "$bytes" -gt 0;rm -- "$out"
done
test -f unified-work/candidate.mp4
python3 scripts/nz_pixel_science_3d_office_qa.py --candidate unified-work/candidate.mp4 --out gateway-out

