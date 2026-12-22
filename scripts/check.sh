#!/usr/bin/env bash
# Offline checks only. Run ./scripts/check.sh web for the portable subset.
set -euo pipefail
cd "$(dirname "$0")/.."
for file in src/web/*.js tests/verify.js tests/panels.cjs; do node --check "$file"; done
node tests/panels.cjs
if [[ "${1:-}" == web ]]; then exit 0; fi
if [[ "$(uname -s)" != Darwin || "$(uname -m)" != arm64 ]]; then
    echo "The native suite requires an Apple Silicon Mac. Use scripts/check.sh web for the portable checks." >&2
    exit 1
fi
mkdir -p build/cache
flags=(-module-cache-path build/cache)
swiftc "${flags[@]}" src/Monitor.swift src/LocalActivity.swift src/Daylight.swift tests/main.swift -lsqlite3 -o build/monitor-tests
build/monitor-tests
swiftc "${flags[@]}" src/Monitor.swift src/LocalActivity.swift tests/providers/main.swift -lsqlite3 -o build/provider-tests
build/provider-tests
swiftc "${flags[@]}" src/Weather.swift tests/network/main.swift -o build/weather-check
build/weather-check
bash src/build.sh
plutil -lint 'build/Gabriel Inc.app/Contents/Info.plist'
codesign --verify --strict 'build/Gabriel Inc.app'
diff -qr src/web 'build/Gabriel Inc.app/Contents/Resources/web'
