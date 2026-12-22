# Current state

Start with this file, then [next steps](NEXT_STEPS.md), [decisions](DECISIONS.md) and [recent changes](WORKLOG.md). Check [open PRs](https://github.com/gabrielkaiser25/gabriel-inc/pulls) and [issues](https://github.com/gabrielkaiser25/gabriel-inc/issues) before choosing work. A branch describes its own snapshot. Only merged changes count as shipped on main.

## Baseline

Gabriel Inc. 2.9 is an Apple Silicon macOS 14+ app. It has a Swift/AppKit host, a bundled WebKit scene, and no server or runtime package installation. The public source starts from a clean import. There is no imported development history or user data.

The ten primary desks span four rooms. Eight lounge seats are reserved for recognized subagents. The left panels are honey oak and the right panels are frosted glass. Characters and the cat share the same floor graph. A finished helper can deliver a decorative report to its own main agent. The cat's portrait is on the upper-left wall. Do not lose the cooler schedule, petting, rain-watching, optional stereo ambience, changing light, clock and calendar.

## Where to make changes

| Area | Source | First check |
| --- | --- | --- |
| App, timer and native bridge | `src/main.swift`, `src/build.sh`, `src/Info.plist` | Synthetic WebKit harness and signed build |
| Codex, Claude and review processes | `src/Monitor.swift` | `tests/main.swift` |
| Process ancestry, Gemini, Grok | `src/LocalActivity.swift` | `tests/providers/main.swift` |
| Weather, caching and daylight | `src/Weather.swift`, `src/Daylight.swift`, `src/web/sky.js`, `weather.js` | Stubbed requests, expiry and opt-in |
| Occupancy and UI | `src/web/app.js`, `providers.js`, `index.html`, `style.css` | Counters, inspector, overflow, hidden titles |
| Floor and movement | `src/web/paths.js`, `doors.js`, `commute.js`, `handoff.js`, `lounge.js` | `node tests/panels.cjs` |
| Sprites and interactions | `src/web/office.js`, `studio.js`, `cat.js`, `greeting.js`, `cooler.js`, `window-cat.js` | Demo and both fixture window sizes |

## Known limits

Cloud-only or very brief work can be missed. Local data formats may change. Grok's heartbeat may be delayed, and multiple commands can share one seat. The UI summarizes observed events, never private reasoning. Live weather is opt-in and fixed to Lisbon. Builds are ad hoc signed locally. No notarized distribution or automatic updater is set up.

## Keeping this accurate

Update this file when capabilities or limits change. Put architectural reasons in [decisions](DECISIONS.md) and test evidence in [the worklog](WORKLOG.md). Keep active task ownership, exact heads and blockers on the relevant GitHub issue or PR. If work stays local, identify the branch and remaining steps in a local handoff and tell the maintainer what other chats cannot see.
