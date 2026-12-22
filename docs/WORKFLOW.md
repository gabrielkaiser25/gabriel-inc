# Collaboration and review

## Begin with a shared baseline

Use one author and one branch per task. Check the trusted instructions at the latest fetched main revision. Read [STATE](STATE.md), [NEXT_STEPS](NEXT_STEPS.md), [DECISIONS](DECISIONS.md) and [WORKLOG](WORKLOG.md). Run `./scripts/context.sh --github` if network access is allowed. Check for active work before claiming an issue. Use the issue or draft PR to share scope, owner, branch and acceptance criteria when posting is authorized. Keep concurrent chats in separate worktrees. Never reset, discard or silently absorb another chat's edits.

Use GitHub to coordinate across computers. Local worktrees and unsaved chat transcripts cannot establish the state of a remote branch. A read-only question or review is not an implementation request.

## Review a change

1. Reproduce the problem with synthetic data. Write down what should happen and one case that should stay unchanged. Choose the smallest useful test. See [Contributing](../CONTRIBUTING.md).
2. Inspect every changed path, dependency, script and workflow. Stage only intended files, including additions. Check for personal identifiers as well as secrets. Run the relevant tests and scan. CI must use read-only repository permissions and untrusted contributions must have no access to secrets.
3. Run `./scripts/review.sh origin/main` to identify the exact base and proposed tree. Read the resulting diff. Review new images in Demo and check their provenance. The script is local and never submits a review.
4. For maintainer-led work, use a fresh independent reviewer before committing. A Codex author should seek Claude review, and a Claude author should seek Codex review. If unavailable, request human review and mark it pending. Contributors can submit a draft to request review. Use the full scoped diff, requirements, sanitized test evidence and known limitations. Never give a reviewer credentials, machine logs, unrelated files, other agents' deliberations or a suggested verdict.
5. The reviewer checks correctness, privacy, regressions, missing tests and the acceptance cases. Record the reviewed base, tree, reviewer, checks actually run, findings and explicit verdict. Fix material problems and rerun checks. Any tree change invalidates the previous pass. After two inconclusive correction rounds, stop and give the maintainer a concrete decision.
6. Verify that `git rev-parse 'HEAD^{tree}'` matches the reviewed tree. Publish only the authorized feature branch and PR. Include the review record and current head. If a hosted reviewer is configured, verify its actual identity and result on that head. A request, reaction or automatic check cannot stand in for an independent verdict.
7. Monitor the PR checks. A new base requires integration and retesting. Keep review status, CI, merge approval and release approval separate. Only the maintainer can authorize a merge, release or change in distribution.

No external reviewer credentials or bot installations are bundled with the project. The scripts do not start models. No project rule grants permission to use a paid service.

## Handoff between chats

Before pausing, leave a short factual summary on the task when authorized. Include the branch, base and head, what changed, exact tests, review status, owner decisions and one concrete next step. For work kept private, leave the same information locally under ignored `.review/` and identify its location to the maintainer. Update the shared documents in the PR as facts change. A new chat should verify those facts against Git before proceeding.
