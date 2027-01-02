#!/usr/bin/env bash
set -euo pipefail
PYTHONPATH=scripts python3 -c 'import json,nz_liminal_fixture as L; from pathlib import Path; L.authorize_dispatch(json.loads(Path("gateway-out/receipt.json").read_bytes()))'
command -v google-chrome
git init -q liminal-kit
git -C liminal-kit remote add origin https://github.com/satyaxbt/reel-skills.git
git -C liminal-kit sparse-checkout init --no-cone
git -C liminal-kit sparse-checkout set --no-cone /LICENSE /template/index.html /kit/story-kit.js /kit/story-3d.js /kit/vendor/three.min.js /kit/pixel-font.js /scripts/render-video.mjs /scripts/lib/chrome.mjs /scripts/lib/encode.mjs /scripts/lib/sfx.mjs
git -C liminal-kit fetch -q --filter=blob:none --depth=1 origin abb8f8b0849714fe220bf7a8c49b4e00b6e96079
git -C liminal-kit checkout -q --detach FETCH_HEAD
python3 scripts/nz_liminal_neutral.py prepare
cp liminal-kit/kit/vendor/three.min.js liminal-kit/three-r160.cjs
node engines/reel/liminal-neutral-proof/preflight.cjs liminal-kit/three-r160.cjs > liminal-out/source-geometry.json
rm liminal-kit/three-r160.cjs
node --check liminal-kit/scripts/nz-liminal-neutral-native.mjs
node liminal-kit/scripts/nz-liminal-neutral-native.mjs liminal-kit/nz/index.html --size 720x1280 --query scale=1 --fps 60 --no-audio --nz-neutral-capture 2>&1 | tee liminal-out/native.log
python3 scripts/nz_liminal_neutral.py finish
python3 scripts/nz_liminal_fixture.py native
