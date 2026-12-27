#!/bin/sh
# Regenerates docs/animation-research/measurements.md and the pose sheets.
# Needs `npm install` once (for esbuild). No browser, no network.
set -eu
cd "$(dirname "$0")/.."

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
${ESBUILD:-npx esbuild} scripts/animation-report.ts --bundle --platform=node --outfile="$TMP/report.cjs" --log-level=warning
node "$TMP/report.cjs"
