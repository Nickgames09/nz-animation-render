#!/usr/bin/env bash
# Exact source capture and dedicated encode only in isolated free runner.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "${GITHUB_REF:-}" = refs/heads/test/dot-process-3d-host-office-proof-v6-20270102
test "${NZ_PUBLIC_REPO:-}" = true
python3 scripts/nz_process3d_fixture.py require-render
command -v ffmpeg;command -v ffprobe
verify_native(){
python3 - <<'PY'
import hashlib,json
from pathlib import Path
r=json.loads(Path('gateway-out/receipt.json').read_text());d=Path('process3d-frames')
assert d.is_dir() and not d.is_symlink() and r['motor']=='reel-skills-process-3d-host'
f=sorted(d.iterdir());assert [p.name for p in f]==[f'f{i:04d}.jpg' for i in range(540)] and all(p.is_file() and not p.is_symlink() for p in f)
hh=[hashlib.sha256(p.read_bytes()).hexdigest() for p in f]
assert len(set(hh))==540 and hashlib.sha256('\n'.join(hh).encode()).hexdigest()==r['check_nativo_browser']['source_frame_list_sha256']
PY
}
verify_native
mkdir unified-work
VF="scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE"
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i process3d-frames/f%04d.jpg -frames:v 540 -vf "$VF,scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pic_th=0.98" -an -f null - 2>gateway-out/process3d-source-gate.log
if grep -qE 'freeze_start|black_start' gateway-out/process3d-source-gate.log;then exit 1;fi
ffmpeg -v error -nostdin -xerror -framerate 60 -i process3d-frames/f%04d.jpg -frames:v 540 -vf "$VF" -an -fps_mode passthrough -f framemd5 gateway-out/process3d-source-decoded.md5
python3 - <<'PY'
from pathlib import Path
hh=[l.rsplit(',',1)[-1].strip() for l in Path('gateway-out/process3d-source-decoded.md5').read_text().splitlines() if l and not l.startswith('#')]
assert len(hh)==len(set(hh))==540
PY
# Historical CRF20 first. Only an actually oversized regular file allows one CRF22 retry.
for crf in 20 22;do
 tmp="unified-work/process3d-crf-$crf.mp4";test ! -e "$tmp" && test ! -L "$tmp"
 verify_native
 ffmpeg -v error -nostdin -xerror -n -framerate 60 -i process3d-frames/f%04d.jpg -frames:v 540 -vf "$VF" -an -c:v libx264 -crf "$crf" -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr "$tmp"
 test -f "$tmp" && test ! -L "$tmp";bytes=$(stat -c%s "$tmp");test "$bytes" -gt 0
 printf 'crf=%s bytes=%s\n' "$crf" "$bytes" | tee -a gateway-out/process3d-encode-size.log
 if test "$bytes" -le 5000000;then verify_native;mv -T "$tmp" unified-work/candidate.mp4;break;fi
 rm -- "$tmp"
done
test -f unified-work/candidate.mp4 && test ! -L unified-work/candidate.mp4
python3 scripts/nz_process3d_office_qa.py
