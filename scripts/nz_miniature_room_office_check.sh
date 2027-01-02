#!/usr/bin/env bash
# Runner-only pinned historical Three/Playwright kit, exact free native state/browser.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
S=miniature-room-stage
git init -q miniature-room-kit
git -C miniature-room-kit remote add origin https://github.com/satyaxbt/reel-skills.git
git -C miniature-room-kit sparse-checkout init --no-cone
git -C miniature-room-kit sparse-checkout set --no-cone /LICENSE /kit/story-kit.js
git -C miniature-room-kit fetch -q --filter=blob:none --depth=1 origin abb8f8b0849714fe220bf7a8c49b4e00b6e96079
git -C miniature-room-kit checkout -q --detach FETCH_HEAD
python3 scripts/nz_miniature_room_fixture.py prepare --kit miniature-room-kit --stage "$S" --receipt gateway-out/receipt.json
P=engines/reel/logo-reveal-gateway/pinned
printf '%s  %s\n' 8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6 "$P/package.json" | sha256sum -c -
printf '%s  %s\n' 1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f "$P/package-lock.json" | sha256sum -c -
cp "$P/package.json" "$P/package-lock.json" "$S/"
(cd "$S" && npm ci --ignore-scripts --no-audit --no-fund)
mkdir "$S/vendor"
cp "$S"/node_modules/three/build/*.js "$S/vendor/"
node --check "$S/render-scene.mjs"
node --check "$S/render.mjs"
export CHROME="$(command -v google-chrome)"
node "$S/render.mjs" 2>&1 | tee gateway-out/miniature-room-native.log
python3 scripts/nz_miniature_room_fixture.py finish --stage "$S" --receipt gateway-out/receipt.json
python3 scripts/nz_geo_unified.py browser-checked --receipt gateway-out/receipt.json

