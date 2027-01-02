#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "$(pwd -P)" = "${GITHUB_WORKSPACE:?}"
python3 scripts/nz_cyber_hud_office_qa.py state
export CHROME="$(command -v google-chrome)"
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
(cd cyber-hud-stage && npm ci --ignore-scripts --no-audit --no-fund && node render.mjs reel-skills-cyber-hud --check-only)
python3 scripts/nz_cyber_hud_office_qa.py browser
