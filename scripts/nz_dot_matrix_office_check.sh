#!/usr/bin/env bash
# Native check only in the free, ephemeral GitHub-hosted public runner.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
python3 scripts/nz_dot_matrix_office_qa.py state
test "$(sha256sum dot-matrix-art-stage/package-lock.json | cut -d' ' -f1)" = 1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f
test "$(sha256sum dot-matrix-art-stage/package.json | cut -d' ' -f1)" = 8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
export CHROME="$(command -v google-chrome)"
test -n "$CHROME"
(cd dot-matrix-art-stage && npm ci --ignore-scripts --no-audit --no-fund)
node --check dot-matrix-art-stage/render.mjs
node --check dot-matrix-art-stage/work/reel-skills-dot-matrix-art/render-scene.mjs
node dot-matrix-art-stage/render.mjs reel-skills-dot-matrix-art --check-only 2>&1 | tee gateway-out/dot-matrix-check.log
python3 scripts/nz_dot_matrix_office_qa.py browser
