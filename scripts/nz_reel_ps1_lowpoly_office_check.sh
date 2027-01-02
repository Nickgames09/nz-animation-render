#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
S=ps1-lowpoly-stage
git init -q ps1-kit
git -C ps1-kit remote add origin https://github.com/satyaxbt/reel-skills.git
git -C ps1-kit sparse-checkout init --no-cone
git -C ps1-kit sparse-checkout set --no-cone /LICENSE /template/index.html /kit/story-kit.js /kit/story-3d.js /kit/vendor/three.min.js /kit/pixel-font.js /scripts/render-video.mjs /scripts/lib/chrome.mjs /scripts/lib/encode.mjs /scripts/lib/sfx.mjs /styles/game-and-retro/ps1-lowpoly/story.js
git -C ps1-kit fetch -q --filter=blob:none --depth=1 origin abb8f8b0849714fe220bf7a8c49b4e00b6e96079
git -C ps1-kit checkout -q --detach FETCH_HEAD
python3 scripts/nz_reel_ps1_lowpoly_fixture.py prepare --kit ps1-kit --stage "$S" --receipt gateway-out/receipt.json
node --check ps1-kit/nz/story.js
node --check ps1-kit/scripts/nz-ps1-native.mjs
node scripts/nz_reel_ps1_bootstrap_test.cjs ps1-kit "$S"
cp ps1-kit/kit/vendor/three.min.js "$S/three-r160.cjs"
for p in bloco cilindro; do
 printf '{"version":1,"profile":"%s","fps":60,"duration":9}\n' "$p" > "$S/profile-$p.json"
 node engines/reel/ps1-lowpoly-gateway/preflight.mjs "$S/profile-$p.json" "$S/three-r160.cjs" > "$S/preflight-$p.json"
done
if [[ "$NZ_OPERATION" == 'render' ]]; then FLAG=--nz-capture; else test "$NZ_OPERATION" = check; FLAG=--nz-check; fi
node ps1-kit/scripts/nz-ps1-native.mjs ps1-kit/nz/index.html --size 720x1280 --query scale=1 --fps 60 --no-audio "$FLAG" 2>&1 | tee gateway-out/ps1-lowpoly-native.log
python3 - <<'PY'
import json
from pathlib import Path
s=Path('ps1-lowpoly-stage');o=Path('ps1-native-out')
(o/'preflight.json').write_text(json.dumps([json.loads((s/f'preflight-{p}.json').read_bytes()) for p in ('bloco','cilindro')]))
PY
python3 scripts/nz_reel_ps1_lowpoly_fixture.py finish --kit ps1-kit --stage "$S" --receipt gateway-out/receipt.json
python3 scripts/nz_geo_unified.py browser-checked --receipt gateway-out/receipt.json

