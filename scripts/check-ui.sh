#!/usr/bin/env bash
# Requires a macOS graphical session. Both runs use synthetic provider data.
set -euo pipefail
cd "$(dirname "$0")/.."
bash src/build.sh '../build/Office Test.app' test
test_bin='build/Office Test.app/Contents/MacOS/GabrielInc'
"$test_bin" --verify "$PWD/tests"
"$test_bin" --verify --compact "$PWD/tests"
