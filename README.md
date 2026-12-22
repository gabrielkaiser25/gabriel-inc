# Gabriel Inc.

[![CI](https://github.com/gabrielkaiser25/gabriel-inc/actions/workflows/ci.yml/badge.svg)](https://github.com/gabrielkaiser25/gabriel-inc/actions/workflows/ci.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-81e6b2)](LICENSE)
![Apple Silicon](https://img.shields.io/badge/macOS-14%2B%20%C2%B7%20Apple%20Silicon-80cafa)

A tiny pixel-art office for the AI agents working on your Mac.

Start a task and watch someone walk in. Subagents take laptops to the sofa, windows or meeting table. When a task finishes, the courier can deliver a little paper report to the main agent. The orange cat in the portrait is the CEO.

![A courier and the office cat moving between four rooms with oak and glass sliding doors](docs/assets/office.gif)

*Simulated activity in the office. No real session data appears in this recording.*

## Try it in a minute

On an Apple Silicon Mac with macOS 14 or newer and Xcode Command Line Tools installed, run

```sh
git clone https://github.com/gabrielkaiser25/gabriel-inc.git
cd gabriel-inc
bash src/build.sh
open "build/Gabriel Inc.app"
```

The build is locally signed. There is no package manager, server or API key to configure. To try the animation without enabling the native monitor, open [src/web/index.html](src/web/index.html) locally in a browser. The browser preview uses simulated workers.

In the app, switch to **Demo**. Wait for the team to sit down and try **Send report** or **Room tour**. Click the thermometer to watch the cat follow raindrops. If motion is paused, use the play button.

## What counts as work?

| Source | When someone takes a seat |
| --- | --- |
| Codex | An active local turn or eligible subagent appears in session events. |
| Claude Code | The local CLI reports a busy or waiting chat, or an active worker has separate metadata. |
| Gemini Antigravity | A recent running session or a recognized local command is observed. |
| Grok | A recognized command is running under the local agent host. Delayed activity counters are hints only. |

Click a provider for its roster. Ten desks are reserved for main agents and eight lounge seats for subagents. Extra workers stay in the roster. A question mark indicates uncertainty. A dash means no local connection.

This is a best-effort display of local signals. Brief tasks, web chats, remote agents and some nested workers may be invisible. A report animation means the monitor saw a finish event. Check the original tool for the outcome.

## Privacy and weather

**Live mode starts with the native app.** It checks local session files, process metadata and selected command arguments, and runs `claude agents --json` if installed. Short titles can influence routing. They are hidden on screen by default. Keep titles hidden when screen sharing. Switching to Demo changes the view. Quit the app to stop polling.

The monitor does not upload agent data or start new AI tasks. Optional Lisbon weather starts off. Enabling it requests a fixed location from [Open-Meteo](https://open-meteo.com/) every 15 minutes. Its [free service terms](https://open-meteo.com/en/terms) cover non-commercial use. Weather data is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [what is read and stored](docs/GUIDE.md#local-access).

## Explore and contribute

- [Office guide](docs/GUIDE.md) covers controls, weather, the cat and signal limitations.
- [Project state](docs/STATE.md) and [next steps](docs/NEXT_STEPS.md) explain the current build and open work.
- [Contributing](CONTRIBUTING.md) covers tests, review and parallel changes.
- [Security](SECURITY.md) explains how to report private issues.

## License and credits

The code and bundled project artwork are available under the [MIT license](LICENSE). The room backdrop was created with AI image generation for this project. The pixel characters, movement, lighting, doors and sound are generated in code. The provider names identify compatible tools. This is an independent community project.
