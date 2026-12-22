#!/usr/bin/env bash
# Read local context first. Only --github contacts the upstream repository.
set -euo pipefail
cd "$(dirname "$0")/.."
git status --short --branch
git worktree list
git log -5 --oneline
cat docs/STATE.md docs/NEXT_STEPS.md
if [[ "${1:-}" == --github ]]; then
    gh pr list --repo gabrielkaiser25/gabriel-inc --state open --limit 50
    gh issue list --repo gabrielkaiser25/gabriel-inc --state open --limit 50
fi
