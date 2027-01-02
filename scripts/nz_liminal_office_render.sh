#!/usr/bin/env bash
set -euo pipefail
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
 sudo apt-get -o Acquire::Retries=1 -o Acquire::http::Timeout=15 update -qq
 sudo apt-get -o Acquire::Retries=1 -o Acquire::http::Timeout=15 install -y -qq --no-install-recommends ffmpeg
fi
python3 scripts/nz_liminal_neutral_encode.py
python3 scripts/nz_liminal_fixture.py finalize
