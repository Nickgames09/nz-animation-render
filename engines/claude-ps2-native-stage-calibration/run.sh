#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true;test "${RUNNER_ENVIRONMENT:-}" = github-hosted;test "${RUNNER_OS:-}" = Linux;test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
D=engines/claude-ps2-native-stage-calibration;S=ps2-stage-native;O=ps2-stage-native-out
mkdir "$O"
python3 "$D/prepare.py" --request "$D/proof-request.json" --dest "$S"
cp "$S/receipt.json" "$O/receipt.json"
python3 - <<'PY'
import json,os,hashlib
from pathlib import Path
r=json.load(open('ps2-stage-native-out/receipt.json'));raw=Path('engines/claude-ps2-native-stage-calibration/proof-request.json').read_bytes()
assert hashlib.sha256(raw).hexdigest()==r['request_sha256']=='7969a24c0a812da6343470c2872c6f9dd9009170c514d3c47596771dcae84589'
assert r['origem_sha256']=='c2c3f3d85d994785e368468cbe965c85813ba89972fbb54bae55a684b859b535' and r['git_commit']==os.environ['GITHUB_SHA']
assert r['id']=='unit-ps2-stage-native-20270102' and r['motor']=='ps2' and r['config']=={'version':1,'profile':'prismas','fps':30,'duration':12}
assert r['frames']==360 and r['fps']==30 and r['layout']==[720,1280] and r['native_raster']==[432,768]
assert r['publicacao'] is False and r['proof_only'] is True and r['gateway_ready'] is False and r['render_executado'] is False and r['estado']=='prepared' and r['audio']=='mudo'
PY
P=engines/reel/logo-reveal-gateway/pinned
printf '%s  %s\n' 8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6 "$P/package.json"|sha256sum -c -
printf '%s  %s\n' 1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f "$P/package-lock.json"|sha256sum -c -
cp "$P/package.json" "$P/package-lock.json" "$S/"
(cd "$S" && npm ci --ignore-scripts --no-audit --no-fund)
node --check "$S/scene.mjs";node --check "$S/render.mjs";node --check "$S/timeline.mjs"
export CHROME="$(command -v google-chrome)"
node "$S/render.mjs" "$S/out" 2>&1|tee "$O/render.log"
python3 "$D/qa.py" source --stage "$S" --out "$O"
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null;then sudo apt-get update -qq;sudo apt-get install -y -qq --no-install-recommends ffmpeg;fi
mkdir ps2-stage-encode-work
VF="scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE"
SRC="$S/out/frames/f%04d.jpg"
ffmpeg -hide_banner -nostdin -xerror -framerate 30 -i "$SRC" -frames:v 360 -vf "$VF,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>"$O/source-full-gate.log"
if grep -Eq 'freeze_start|black_start' "$O/source-full-gate.log";then exit 1;fi
ffmpeg -hide_banner -nostdin -xerror -framerate 30 -i "$SRC" -frames:v 360 -vf "$VF,scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>"$O/source-scaled-gate.log"
if grep -Eq 'freeze_start|black_start' "$O/source-scaled-gate.log";then exit 1;fi
ffmpeg -v error -nostdin -xerror -framerate 30 -i "$SRC" -frames:v 360 -vf "$VF" -an -fps_mode passthrough -f framemd5 "$O/source-converted.md5"
ffmpeg -v error -nostdin -xerror -framerate 30 -i "$SRC" -frames:v 360 -vf "$VF,scale=180:320:flags=area,format=gray" -an -f rawvideo ps2-stage-encode-work/source-gray.raw
python3 "$D/qa.py" converted --stage "$S" --out "$O"
for crf in 22 24 26;do
 out=ps2-stage-encode-work/candidate-$crf.mp4
 ffmpeg -v error -nostdin -xerror -n -framerate 30 -i "$SRC" -frames:v 360 -vf "$VF" -an -c:v libx264 -crf "$crf" -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr "$out"
 test -f "$out" && test ! -L "$out";bytes="$(stat -c %s "$out")";printf 'crf=%s bytes=%s\n' "$crf" "$bytes"|tee -a "$O/encode-size.log"
 if (( bytes>0 && bytes<=5000000 ));then mv -T "$out" ps2-stage-encode-work/candidate.mp4;break;fi
 test "$bytes" -gt 0;rm -- "$out"
done
test -f ps2-stage-encode-work/candidate.mp4
python3 "$D/qa.py" finish --stage "$S" --out "$O" --video ps2-stage-encode-work/candidate.mp4
