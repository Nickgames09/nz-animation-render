#!/usr/bin/env bash
# Native check only in the free, ephemeral GitHub-hosted public runner.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
python3 scripts/nz_glow_particles_office_qa.py state
test "$(sha256sum glow-particles-stage/package-lock.json | cut -d' ' -f1)" = 1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f
test "$(sha256sum glow-particles-stage/package.json | cut -d' ' -f1)" = 8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
export CHROME="$(command -v google-chrome)"
test -n "$CHROME"
(cd glow-particles-stage && npm ci --ignore-scripts --no-audit --no-fund)
node --check glow-particles-stage/render.mjs
node --check glow-particles-stage/work/reel-skills-glow-particles/render-scene.mjs
node glow-particles-stage/render.mjs reel-skills-glow-particles --check-only 2>&1 | tee gateway-out/glow-particles-check.log
python3 scripts/nz_glow_particles_office_qa.py browser
