#!/usr/bin/env bash
# Dedicated Aurora Glass route. Execute only on existing free temporary Actions runner.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
python3 scripts/nz_aurora_office_qa.py state
python3 scripts/nz_aurora_office_qa.py ready-check
export CHROME="$(command -v google-chrome)"
(
 cd aurora-glass-check-work
 npm ci --ignore-scripts --no-audit --no-fund
 python3 ../scripts/nz_aurora_office_qa.py ready-check
 node --check render-scene.mjs
 node --check render.mjs
 node render.mjs --check-only 2>&1 | tee ../gateway-out/aurora-check.log
)
python3 scripts/nz_aurora_office_qa.py browser
