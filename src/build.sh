#!/bin/bash
set -eu
cd "$(dirname "$0")"
target="${1:-../build/Gabriel Inc.app}"
temp="$(mktemp -d)"
trap 'rm -rf -- "$temp"' EXIT
bundle="$temp/Gabriel Inc.app"
folder="$bundle/Contents"
mkdir -p "$folder/MacOS" "$folder/Resources/web" ../build/cache
cp Info.plist "$folder/"
cp web/* "$folder/Resources/web/"
if test -f Office.icns;then cp Office.icns "$folder/Resources/";fi
if [[ "${2:-}" == test ]]; then flags=(-D TEST); else flags=(-O); fi
swiftc -target arm64-apple-macosx14.0 -module-cache-path ../build/cache "${flags[@]}" Monitor.swift LocalActivity.swift -lsqlite3 Daylight.swift Weather.swift main.swift -o "$folder/MacOS/GabrielInc"
codesign --force --sign - "$bundle"
ditto --norsrc "$bundle" "$target"
codesign --verify "$target"
