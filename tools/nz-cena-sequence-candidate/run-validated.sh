#!/usr/bin/env bash
# Candidate only: no installs/fetch/Actions. Invoke on approved prepared runner, not locally.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
engine="$(realpath "${NZ_ENGINE_DIR:?exact existing gallery engine directory}")"
template="$(realpath "${NZ_TEMPLATE:?existing audit-pinned native template}")"
work="${NZ_PROOF_WORK:?new private scratch path}"
deliver="${NZ_PROOF_REVIEW:?new review artifact output path}"
chrome="${CHROME:?Chrome must already be available}"
[[ ! -e "$work" && ! -e "$deliver" && -x "$chrome" ]]
for bin in node python3 ffmpeg ffprobe git; do command -v "$bin" >/dev/null; done
[[ "$(git hash-object "$template")" == b2cc58b0ddff32bf39087e473e6dd9e41be960e4 ]]
for pair in "scene.mjs:809defec4b4d025d4055f3f3e7196fb3e29271fa" "timeline.mjs:cba121c37c834b95e3c9a8548b2ac4bde98b77f6" "prepare.mjs:29c64e8de08127b50293b268db398c52d18c96c9" "package.json:baff2aaf783c9781f01fc330210eba260af616d9" "package-lock.json:0f5504a0218bc70074cc3972368cebf1f3eb6447" "render_cena.mjs:58948a551223d934abe9571f6925bc91779216a6" "qa_cena.py:1c38c89b31611290ce2ba60d21361c0f6135db9e"; do
 name="${pair%:*}"; [[ "$(git hash-object "$engine/$name")" == "${pair#*:}" ]] || { echo "Divergent original: $name"; exit 1; }
done
# No install or version substitution. The actual browser gate verifies THREE.REVISION too.
python3 - "$engine" <<'PY'
import json,sys
from pathlib import Path
p=Path(sys.argv[1])/'node_modules'
for name,ver in [('three','0.169.0'),('playwright','1.49.1'),('@fontsource/montserrat','5.1.0')]:
 assert json.loads((p/name/'package.json').read_text())['version']==ver,name
PY
[[ "${NZ_CENA_TEST_ONLY:-}" == 1 ]]
stage="$(realpath "${NZ_VALIDATED_STAGE:?validated candidate stage}")"
request="$stage/engine-request.json"
[[ "$(realpath "$here")" == "$stage/runtime" && -f "$stage/stage.json" && -f "$request" && ! -L "$request" ]]
expected="$(python3 -c 'import json,sys;d=json.load(open(sys.argv[1]));assert d["estado"]=="validated_test_only" and not d["office_route_active"] and not d["publicacao"];print(d["engine_request_sha256"])' "$stage/stage.json")"
[[ "$(sha256sum "$request" | cut -d' ' -f1)" == "$expected" ]]
export NZ_VALIDATED_REQUEST="$request"

mkdir -p "$work";work="$(realpath "$work")"
python3 "$here/sequence.py" "$request" --origem "$stage/origin" --saida "$work/prepared"
cp "$template" "$work/prepared/upstream-template.html"
cp "$here/render_cena.mjs" "$here/props-gate.mjs" "$here/motion-gate.mjs" "$here/shot-gate.mjs" "$work/prepared/"
ln -s "$engine/node_modules" "$work/prepared/node_modules"
(
 cd "$work/prepared"
 node --check scene.mjs
 node prepare.mjs
 python3 - <<'PY'
from pathlib import Path
s=Path('scene.html').read_text();a=s.rindex('<script type="module">')+len('<script type="module">')
Path('assembled-check.mjs').write_text(s[a:s.index('</script>',a)])
PY
 node --check assembled-check.mjs
)
mkdir "$work/out"
cp "$work/prepared/recibo.json" "$work/out/preparacao.json"
CHROME="$chrome" node "$work/prepared/render_cena.mjs" "$work/out" 2>&1 | tee "$work/out/render.log"
python3 "$here/source_qa.py" "$work/out"
# Same source ICC proof and actual sRGB->BT709 conversion from the existing runner.
ffmpeg -v error -n -framerate 60 -i "$work/out/frames/f%04d.jpg" -vf "scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE" -an -c:v libx264 -crf 16 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr "$work/out/nz-cena.mp4"
ffmpeg -v error -n -i "$work/out/nz-cena.mp4" -vf "fps=1,scale=180:320,tile=4x1" -frames:v 1 "$work/out/review.jpg"

if python3 "$here/qa_cena.py" "$work/out/nz-cena.mp4"; then
  :
else
  status=$?
  # Failure remains failure. Retain only small non-media diagnostics, never a review MP4.
  if [[ -f "$work/out/failure.json" ]]; then
    python3 "$here/diagnose_source.py" "$work/out" || echo 'Source comparison unavailable; gate remains blocked'
    if [[ -n "${NZ_PROOF_FAILURE:-}" ]]; then
      [[ ! -e "$NZ_PROOF_FAILURE" ]] || { echo 'Stale failure directory'; exit "$status"; }
      mkdir -p "$NZ_PROOF_FAILURE"
      for n in failure.json source-failure.json quality.log source-quality.log source-qa.json source-frames.json determinism.json motion.json acting-qa.json camera-qa.json preparacao.json; do
        [[ ! -f "$work/out/$n" ]] || cp "$work/out/$n" "$NZ_PROOF_FAILURE/"
      done
    fi
  fi
  exit "$status"
fi

python3 "$here/provenance.py" "$work" "$engine" "$template" "$here"
# Expose only after every gate passes. No original source JPEGs or working directory in artifact.
mkdir -p "$deliver"
for name in nz-cena.mp4 review.jpg receipt.json source-qa.json source-frames.json determinism.json motion.json acting-qa.json camera-qa.json render.log quality.log preparacao.json provenance.json; do cp "$work/out/$name" "$deliver/"; done
