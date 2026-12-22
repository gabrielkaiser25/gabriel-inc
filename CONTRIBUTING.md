# Contributing to Gabriel Inc.

A useful bug report includes the Mac and OS version, provider, a short sequence using simulated tasks, and the expected and observed behavior. Keep personal activity and screenshots of live sessions private. Use [private reporting](SECURITY.md) for security issues.

## Isolate your work

Check [open PRs](https://github.com/gabrielkaiser25/gabriel-inc/pulls) and the [project state](docs/STATE.md). Fork the repository if you do not have write access. In your clone, fetch the base and make a separate worktree for a focused change. Replace the example branch and directory with your own.

```sh
git fetch origin main
git worktree add -b fix/door-clearance ../gabriel-inc-doors origin/main
cd ../gabriel-inc-doors
```

If your fork is behind, start from the current upstream main. Keep the primary checkout available to other chats. See [the review workflow](docs/WORKFLOW.md).

## Check a change

Node.js 24 and the Xcode Command Line Tools are sufficient on an Apple Silicon Mac running macOS 14 or later. No third-party packages are needed for the app. The checks use synthetic data.

| Command | Coverage |
| --- | --- |
| `./scripts/check.sh web` | Portable JavaScript syntax, routes, moving panels, cat and greetings |
| `./scripts/check.sh` | Web checks, Swift monitor, providers, offline weather, native build and signature |
| `./scripts/check-ui.sh` | Two temporary Mac windows exercise the real WebKit interface with fixtures. Screenshots stay in ignored files under tests. |
| `gitleaks dir --redact .` | Local secret scan with Gitleaks installed |

The optional UI check needs a graphical Mac session. A normal launch of the release build starts local monitoring. For animation work, try Demo, Send report, Room tour and the rain preview. Confirm the cat returns home, a worker can change seats without duplication, and paused motion preserves counts. See [the guide](docs/GUIDE.md).

## Open a pull request

Explain the user-visible result, the affected code, tests you ran and anything you could not verify. Use synthetic before and after images for visual changes. Include regression coverage for fixes. Update the relevant context documents. Keep generated builds, private notes and local test captures out of Git. Contributions are under the [MIT license](LICENSE).
