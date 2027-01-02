#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true; test "${RUNNER_ENVIRONMENT:-}" = github-hosted; test "${RUNNER_OS:-}" = Linux; test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
D=engines/reel/cartoon-3d-native-calibration
S=cartoon3d-native-stage; O=cartoon3d-native-out
mkdir "$O"
git init -q cartoon3d-native-kit
git -C cartoon3d-native-kit remote add origin https://github.com/satyaxbt/reel-skills.git
git -C cartoon3d-native-kit sparse-checkout init --no-cone
git -C cartoon3d-native-kit sparse-checkout set --no-cone /LICENSE /kit/story-kit.js
git -C cartoon3d-native-kit fetch -q --filter=blob:none --depth=1 origin abb8f8b0849714fe220bf7a8c49b4e00b6e96079
git -C cartoon3d-native-kit checkout -q --detach FETCH_HEAD
python3 "$D/prepare.py" --kit cartoon3d-native-kit --request "$D/proof-request.json" --dest "$S"
cp "$S/receipt.json" "$O/receipt.json"
python3 - <<'PY2'
import json,os,hashlib
from pathlib import Path
r=json.load(open('cartoon3d-native-out/receipt.json'));raw=Path('engines/reel/cartoon-3d-native-calibration/proof-request.json').read_bytes()
assert hashlib.sha256(raw).hexdigest()==r['request_sha256']=='49892e9ecf519a10bf143f51b75d64b054213f1eae598f860679fa54f8de9f86'
assert r['origem_sha256']=='3f98be85b3c1ef3cc33b711e3c75d02e80e9985678a37282dbb4a6d96517b4fb'
assert r['id']=='unit-reel-cartoon3d-native-20270102' and r['motor']=='reel-skills-cartoon-3d' and r['git_commit']==os.environ['GITHUB_SHA']
assert r['config']=={'version':1,'profile':'cilindro','fps':60,'duration':9} and r['frames']==540 and r['fps']==60 and r['audio']=='mudo'
assert r['publicacao'] is False and r['render_executado'] is False and r['estado']=='prepared' and r['qa_artistico']=='PENDENTE' and r['proof_only'] is True and r['gateway_ready'] is False
PY2
P=engines/reel/logo-reveal-gateway/pinned
printf '%s  %s\n' 8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6 "$P/package.json"|sha256sum -c -
printf '%s  %s\n' 1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f "$P/package-lock.json"|sha256sum -c -
cp "$P/package.json" "$P/package-lock.json" "$S/"
(cd "$S" && npm ci --ignore-scripts --no-audit --no-fund)
mkdir "$S/vendor"; cp "$S"/node_modules/three/build/*.js "$S/vendor/"
node --check "$S/render-scene.mjs";node --check "$S/render.mjs"
export CHROME="$(command -v google-chrome)"
node "$S/render.mjs" 2>&1|tee "$O/render.log"
python3 "$D/qa.py" source --stage "$S" --out "$O"
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
 sudo apt-get update -qq
 sudo apt-get install -y -qq --no-install-recommends ffmpeg
fi
mkdir cartoon3d-encode-work
VF="scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE"
SRC="$S/out/frames/f%04d.jpg"
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>"$O/source-full-gate.log"
if grep -Eq 'freeze_start|black_start' "$O/source-full-gate.log";then exit 1;fi
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF,scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" -an -f null - 2>"$O/source-scaled-gate.log"
if grep -Eq 'freeze_start|black_start' "$O/source-scaled-gate.log";then exit 1;fi
ffmpeg -v error -nostdin -xerror -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF" -an -fps_mode passthrough -f framemd5 "$O/source-converted.md5"
python3 "$D/qa.py" converted --stage "$S" --out "$O"
for crf in 21 23 25;do
 out=cartoon3d-encode-work/candidate-$crf.mp4
 ffmpeg -v error -nostdin -xerror -n -framerate 60 -i "$SRC" -frames:v 540 -vf "$VF" -an -c:v libx264 -crf "$crf" -preset fast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr "$out"
 test -f "$out" && test ! -L "$out"
 bytes="$(stat -c %s "$out")";printf 'crf=%s bytes=%s\n' "$crf" "$bytes"|tee -a "$O/encode-size.log"
 if (( bytes>0 && bytes<=5000000 ));then mv -T "$out" cartoon3d-encode-work/candidate.mp4;break;fi
 test "$bytes" -gt 0;rm -- "$out"
done
test -f cartoon3d-encode-work/candidate.mp4
python3 "$D/qa.py" finish --stage "$S" --out "$O" --video cartoon3d-encode-work/candidate.mp4
