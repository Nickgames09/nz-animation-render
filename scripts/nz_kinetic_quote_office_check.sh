#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "$(pwd -P)" = "${GITHUB_WORKSPACE:?}"
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
python3 scripts/nz_kinetic_quote_office_qa.py state
export CHROME="$(command -v google-chrome)"
(
 cd kinetic-quote-stage
 npm ci --ignore-scripts --no-audit --no-fund
 mkdir out
 node check-native.mjs > out/native-check.json
)
python3 scripts/nz_kinetic_quote_office_qa.py browser
