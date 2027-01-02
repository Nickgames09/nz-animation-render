#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
S=low-poly-city-stage
git init -q city-kit
git -C city-kit remote add origin https://github.com/satyaxbt/reel-skills.git
git -C city-kit sparse-checkout init --no-cone
git -C city-kit sparse-checkout set --no-cone /LICENSE /template/index.html /kit/story-kit.js /kit/story-3d.js /kit/vendor/three.min.js /kit/pixel-font.js /scripts/render-video.mjs /scripts/lib/chrome.mjs /scripts/lib/encode.mjs /scripts/lib/sfx.mjs
git -C city-kit fetch -q --filter=blob:none --depth=1 origin abb8f8b0849714fe220bf7a8c49b4e00b6e96079
git -C city-kit checkout -q --detach FETCH_HEAD
python3 scripts/nz_low_poly_city_fixture.py prepare --kit city-kit --stage "$S" --receipt gateway-out/receipt.json
node --check city-kit/nz/story.js
node --check city-kit/scripts/nz-city-native.mjs
cp city-kit/kit/vendor/three.min.js "$S/three-r160.cjs"
for p in solo elevado; do
 printf '{"version":1,"profile":"%s","fps":60,"duration":9}\n' "$p" > "$S/profile-$p.json"
 node engines/reel/low-poly-city-gateway/preflight.mjs "$S/profile-$p.json" "$S/three-r160.cjs" > "$S/preflight-$p.json"
done
if [[ "$NZ_OPERATION" == 'render' ]]; then FLAG=--nz-capture; else test "$NZ_OPERATION" = check; FLAG=--nz-check; fi
node city-kit/scripts/nz-city-native.mjs city-kit/nz/index.html --size 720x1280 --query scale=1 --fps 60 --no-audio "$FLAG" 2>&1 | tee gateway-out/low-poly-city-native.log
python3 - <<'PY'
import json
from pathlib import Path
s=Path('low-poly-city-stage');o=Path('city-native-out')
(o/'preflight.json').write_text(json.dumps([json.loads((s/f'preflight-{p}.json').read_bytes()) for p in ('solo','elevado')]))
PY
python3 scripts/nz_low_poly_city_fixture.py finish --kit city-kit --stage "$S" --receipt gateway-out/receipt.json
python3 scripts/nz_geo_unified.py browser-checked --receipt gateway-out/receipt.json

