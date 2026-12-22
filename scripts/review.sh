#!/usr/bin/env bash
# Run from a clean task branch with either a fully staged or committed change.
# This command never contacts a reviewer, posts a comment or publishes files.
set -euo pipefail
cd "$(dirname "$0")/.."
base=$(git rev-parse --verify "${1:-origin/main}^{commit}")
git merge-base --is-ancestor "$base" HEAD || { echo 'Integrate the latest base and retest.' >&2; exit 1; }
git diff --quiet || { echo 'Unstaged changes would be omitted.' >&2; exit 1; }
if [[ -n "$(git ls-files --others --exclude-standard)" ]]; then
    echo 'Untracked files would be omitted. Inspect them before continuing.' >&2
    exit 1
fi
tree=$(git write-tree)
git diff --check "$base" "$tree"
git diff --stat "$base" "$tree"
printf '\nBase %s\nTree %s\n' "$base" "$tree"
printf 'Inspect with git diff --no-ext-diff %s %s\n' "$base" "$tree"
