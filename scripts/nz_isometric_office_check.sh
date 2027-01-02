#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "$(pwd -P)" = "${GITHUB_WORKSPACE:?}"
python3 scripts/nz_isometric_office_qa.py state
export CHROME="$(command -v google-chrome)"
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 PYTHONDONTWRITEBYTECODE=1
(
 cd isometric-stage
 npm ci --ignore-scripts --no-audit --no-fund
 node render.mjs --check-only
 cp out/determinism.json out/determinism-check.json
 node check_motion.cjs out/motion-check.json out/motion-physical-check.json
 NZ_PHYSICS_DIR="$PWD" python3 check_plan.py out/motion-check.json out/physics-check.json
)
python3 scripts/nz_isometric_office_qa.py browser
