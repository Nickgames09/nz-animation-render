#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
python3 scripts/nz_liquid_motion_export.py --ready
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
 sudo apt-get update -qq
 sudo apt-get install -qq -y --no-install-recommends ffmpeg
fi
mkdir liquid-motion-work
node kit/scripts/render-video.mjs kit/nz/index.html --size 720x1280 --query scale=1 --fps 60 --crf 20 --no-audio --out liquid-motion-work/candidate.mp4 2>&1 | tee gateway-out/render.log
python3 scripts/nz_liquid_motion_export.py --candidate liquid-motion-work/candidate.mp4
