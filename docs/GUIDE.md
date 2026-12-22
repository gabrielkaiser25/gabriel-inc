# Gabriel Inc.

This is a local Apple Silicon Mac app for observing Codex, Claude Code, Gemini Antigravity and Grok activity. The app uses AppKit and WebKit. The furnished interior is bundled artwork adapted from an original generated pixel-art concept. The app draws the interactive workstations, people, cat, weather and room lighting in real time. Live Lisbon weather is optional. No external images, local server, login or API key are needed.

Each workstation faces its worker on a diagonal. The glowing edge of a busy screen faces the agent and the emblem on the casing identifies the provider. Look for the blue Codex terminal, orange Claude sun, purple Gemini star or silver Grok ring. A gold light indicates a wait. The worker keeps the same appearance when changing rooms. A colored dot beside an activity identifies the provider. Hover or focus the desk to see its name.

## Four connected rooms

| Room | Desks |
| --- | --- |
| Creative studio, upper left | Design and Docs |
| Engineering lab, upper right | Code, Testing and APIs |
| Research and Finance, lower left | Finance and Research |
| Operations center, lower right | Data, Security and Ops |

The Creative Studio and Research and Finance use honey oak sliding panels with brass pulls. Engineering and Operations use frosted glass. Each pair slides into its wall as a worker or the cat approaches. The sensors turn green and keep both leaves retracted through the crossing, including a pause to pet the cat. The straight walking lanes follow the tracks. Walking along the central hall or sleeping on the cushion leaves them closed.

In Demo with animation on, wait for the Research agent to sit and click **Room tour**. Each click sends that worker to the next available room and calls the cat over. The usual loop visits Code, Docs, Security and Research. Click again after the worker sits down. The cat takes his own route and can arrive later. Switching to Live restores actual activity.

## Lounge seats

Main agents use the ten department desks. Identified Claude and Codex subagents bring laptops to eight separate places. There are two seats on the sofa and one reading chair in Research and Finance, three seats by the windows, and two chairs at the round Operations table. The first three arrivals spread out across the three areas. Each worker keeps their seat as others come and go. The rainy-day perch on the right stays clear for the cat.

The provider and activity counts include subagents. The free desk count covers only the ten department desks. A ninth subagent appears off floor in the roster until a lounge seat opens up. Tasks remain associated with their original departments wherever people sit.

Hover or focus a seated subagent for a task bubble. To move someone, select the worker and choose another **Seat assignment**. Main agents can move between desks and subagents can move between lounge seats. To invite the cat to any seat, open its inspector and choose **Call the cat**. These options only affect the display and never change real assignments. Both workers and the cat navigate connected aisle and doorway waypoints in src/web/paths.js. The room tour uses the same movement behavior as an ordinary desk change.

## Delivering a report

When a visible Claude or Codex subagent finishes, the live count updates immediately. If its main agent has a desk, the subagent carries a folded report through the office, hands it over, gets a nod and walks back out. Several reports to the same desk arrive in turn. If you move the main agent before the exchange, the courier follows the new assignment.

The app matches Claude workers to their session and Codex workers to the parent thread recorded in local session metadata. It looks for a Claude finish marker or a Codex task completion event for a previously active worker. If the task disappears without a finish signal, the main agent is away, or the relationship cannot be resolved, the worker takes the direct exit. No messages or files are sent. The report and acknowledgement are decorative and say nothing about whether the task succeeded.

To see it in **Demo**, leave animation on, wait for the team to sit down and click **Send report**. Each click finishes one simulated subagent task. End the shift and start another to reset the team. Turning off animation skips handoffs.

## Using the office

- Open Gabriel Inc.app. Live checks for activity on this Mac about every three seconds. Let a new turn start to see a seat fill. New agents enter on the front rug or come from the water cooler, walk to their chairs and sit. When their turn finishes, they get up and walk out. The counters and desk lights reflect observed activity immediately. A short job may end before a character reaches the seat.
- Choose Demo to see a simulated shift with six desk workers, four subagents, all four providers and one waiting agent. Look for Gemini in Research and Grok in Ops. Choose Live to restore your local view. Use End shift and Start shift to send them home and bring them back. The simulation never starts a real agent. Paused animation and Reduce Motion skip the walk so the floor still shows current occupancy.
- Select a desk to see its department or inspect the current task. You can manually assign a session to a different seat for the current app run. This only changes the display.
- Select a provider in the header to inspect its local signals and workers. A zero means no work detected. A question mark flags an uncertain or delayed reading. A dash means there is no connection to a local source. With a worker present, an amber dot alongside a count indicates reduced visibility. Select the footer counts for the full roster. If all ten desks are full, extra workers appear under Off floor in the roster.
- Select **Claude** to see how many chats, subagents and one-shot CLI tasks make up its total. Each subagent is listed under its parent with the lounge position or Off floor. A parent with four subagents contributes five workers while active. A second active chat brings the total to six. An idle parent can still have workers and uses no desk. Chat numbers are local to the current app run.
- Select a Claude subagent to see its parent chat and estimated task category. Use **Show task title** in the inspector to reveal an available short assignment name. Titles are hidden by default.
- Select the connection indicator or settings button to check individual sources, enable local session titles or hide speech bubbles. Pausing motion leaves the status feed active. Press Escape to close an inspector.
- Quit with Command-Q to stop polling. There is no background service or login item.

## Lisbon weather

Use the weather button in the footer or the small thermometer next to the wall clock. The wall shows rounded degrees Celsius. The weather panel shows temperature, cloud cover, wind, precipitation, the time of the estimate and the next check. Use the refresh switch to turn the external feed on or off. See the [provider terms](https://open-meteo.com/en/terms) before enabling it.

The app retrieves [Open-Meteo current weather](https://open-meteo.com/en/docs) for a fixed point in Lisbon (38.72° N, 9.14° W). This is a model estimate for the city. Brief showers and local conditions may differ from the animation. [Weather data by Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), interpreted for the artwork, dialogue and optional sound. This build uses their free service for personal, non-commercial use.

Weather starts off. Once enabled, the native client checks for a reading at launch, reuses a recent one and refreshes every 15 minutes while running. After sleep it checks whether an update is due. No agent context, workspace data, GPS or session titles go into the request. As with other internet connections the provider receives your public IP address. If an update fails, the last good reading is marked Cached. After one hour from its model timestamp the display falls back to the local daylight cycle without simulated live conditions.

Choose Demo for a 90-second simulated shower with umbrella arrivals and the cat’s walk. For a preview without switching modes, click the thermometer, then Watch the cat in the rain. He walks to the right window, jumps onto the sill and bats at a moving droplet. Rain may interrupt his nap. You can still pet him there. Weather previews have a separate label and do not replace the real temperature. Click the preview label to end one early. The buttons over the glass still preview times of day independently.

During wet weather, new arrivals fold their umbrellas as they enter. The water cooler has weather-specific chatter as well as the usual topics. At night, city lights reflect on the floor. The weather panel includes nine preview scenes and a switch for gentle storm lighting. Paused animation disables lightning and motion.

Rain sounds start muted on every launch. In the weather panel, enable Play when it rains and use the volume slider. The stereo ambience is synthesized locally, fades in during live or preview rain and fades out in dry weather. It never uses the microphone or changes system volume.

## Water cooler

The clock and calendar between the windows use your Mac’s local time. At midnight the calendar updates its month abbreviation and day, including on leap days and at the start of a new year.

The top-right water cooler is open from 8 AM until 8 PM local time. In Live, the first pair arrives after a random 1–5 minute wait. Both guests walk in from the front rug through the main hall and along the windows. The farther guest enters first, and the nearer one leaves first. They retrace their steps to the front entrance after 2–5 minutes of conversation. The next visit starts after another 8–18 minutes. The cooler stays empty if there are fewer than two characters free or too little time for a full visit before closing. A new task can end a break early. The worker heads to the desk from their current position, and their partner returns to the front entrance. This also applies if a task arrives while they are walking. The next visit uses another random pair.

Switch from Live to Demo during opening hours to see the first pair start arriving after 4–9 seconds. Switching back resumes the Live schedule. The sky preview doesn’t change the calendar, clock or visiting hours.

All dialogue is scripted, with no model calls, session content or effect on the roster. Click during a visit to start another conversation. In Settings, turn off Idle conversations to leave the room empty, or turn off Show speech bubbles to hide the dialogue. Pausing motion freezes the chatter while the schedule continues.

## The cat and the city

Look for the CEO portrait on the awards wall to the left of the first window. The office cat wears a red bow tie above his brass plaque. His picture light stays on after dark.

The office cat starts with a short nap. He gets up after roughly 18 to 28 seconds, stretches, takes one of five walks and returns to his cushion. Later naps last roughly 75 to 180 seconds while the animation is running. Click him while he sleeps to wake him early or while he walks to give him a pat. Choose Resume animation if the office has been paused or Reduce Motion was enabled on first launch.

When an arriving agent crosses paths with the awake cat, they can pause for about a second. The agent bends down for two pats and a little heart floats up. A busy aisle takes priority. Each worker greets him at most once per arrival, and departing workers let him be. This only affects the animation.

To watch a greeting, switch from Live to Demo with animation on and watch beside the cat’s bed in the entrance hall. The demo has its own cat so the real office can resume the same nap or walk when you return.

The city uses the date and the reference coordinates of the Mac’s current time zone in the system zone table. It estimates the sun’s elevation each minute with [NOAA’s solar position equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Seasons affect the light. The moon, stars and windows are decorative. No location permission, GPS, or weather API is needed. If a time zone lacks coordinates, the sky follows a simple local clock cycle.

Click either window to preview dawn, day, sunset and night in succession. Click the preview label to return to the current sky, or wait 30 seconds. The wall clock and live agent feed keep running during a preview.

## Interpreting signals

| Local source | What it shows |
| --- | --- |
| Codex | Start, completion and abort records in recent local session files. Separate subagent turns can take seats. Internal approval helpers are excluded. The app shows a recent action category and model or effort when present. |
| Claude Code | The installed CLI's [agent status list](https://code.claude.com/docs/en/agent-view) reports busy, blocked or waiting sessions. Idle Claude sessions do not occupy seats. |
| Claude subagents | Gabriel Inc. matches recent local worker metadata to a listed Claude chat by its session ID, including work in other worktrees. A finish marker frees the desk at the next poll. Missing or unreadable local metadata can leave a worker undetected. |
| Gemini Antigravity | A recent running or waiting session can take a desk. A recognized tool running under the agy helper keeps a desk when the session briefly returns to idle. If session data is unavailable, the app uses local tools alone. |
| Grok | A recognized tool running under grok-agents takes a desk. The host can report its active count minutes late. Click Grok to see the last fresh count and its timestamp. A delayed count or a recent change to a session file is only a hint. |
| Review processes | A process check recognizes one-shot Claude and ephemeral Codex invocations. When the immediate parent is a compatible ai-review.py runner submitting a packet, it uses the task flag and reported model settings. A preview is not a submission. |

Gemini and Grok use broad labels from tool names. For example, pytest goes to Testing and psql goes to Data. Unclassified sessions default to Code. A single Gemini session and its tools share an identity. When several sessions overlap, the monitor avoids guessing which Gemini session owns each command. Multiple local commands can share one desk. Grok has one desk per active local host. The counter reports workers visible to this app, so a busy command can be counted before the host's delayed report catches up.

A Gemini running signal without a recognized tool goes quiet after five minutes and expires after twenty minutes without an update. A temporarily unreadable database gets a seven-second grace period. A Grok report expires after 85 seconds and is ignored if the corresponding host exited. A change to a Grok session file is marked recent for 20 seconds. Long-running development tools can outlive a turn. Unrecognized commands, tools that finish between samples, and work done entirely in the cloud can be missed. These readers use the local app formats on this Mac, which may change.

The monitor uses the modification time of each Claude subagent log to check freshness. A new task has up to 20 seconds to create a log. After five minutes without an update the worker appears quiet. After twenty minutes the seat clears. This can temporarily hide a long-running tool with no updates. Interrupted tasks without finish markers can remain visible during this period. When the parent session disappears from the status list, its workers leave too. A finish marker does not indicate whether a task succeeded.

For Codex and Claude, task routing prefers the review runner's task key. Otherwise the app uses keywords from a short local title, then a general Code desk. This is a best-effort classification, and a title can describe an older task. The mapping in src/web/app.js covers 21 task categories. Model and effort labels require evidence from a running command or turn context.

Bubbles summarize reported activity, such as a completed command or approval request. They never present private reasoning. A process ending does not establish a successful review. Check the actual local verdict and the matching GitHub confirmation for that.

A session can be missed if it ends between samples, runs in the cloud, has no separate local event stream, or is an internal worker sharing another session. Some Codex waits appear as active turns. A Codex turn becomes quiet after five minutes without file updates and disappears after twenty minutes without updates. The app watches local Codex data formats, which can change. Claude session and process timers start on first observation. GitHub Actions and chat-only traffic are outside this monitor.

## Local access

The Gemini reader opens ~/.gemini/antigravity/conversation_summaries.db read-only and selects conversation ID, status and last-modified time. IDs are mapped in memory to temporary labels. The Grok reader uses the host ID, timestamp and running count from ~/.grok/agent-host-daemon/lifecycle/last-memory.json and checks modification times for the exit marker and session meta.json files. It does not open Grok session files. Both readers use a process snapshot to recognize tool names and parent relationships for the current Mac user. These integrations do not collect chat text, session titles, command arguments or tool output.

For Claude workers the app reads small agent-*.meta.json files in the subagents directory of matching local sessions under ~/.claude/projects. It uses task labels, model, worker identity and completion metadata. It checks companion log timestamps without opening Claude transcripts. Claude may change these local formats.

The monitor reads recent Codex session event files and the title index in ~/.codex, calls claude agents --json and inspects process metadata including arguments of matching CLI clients and potential review parents. It does not initiate reviews, use model APIs, post to GitHub or modify agent configurations. CLI command arguments and session files can contain private information. The monitor maps them in memory to limited labels. It does not save a history of tasks or transmit activity to any server. The app stores display preferences, the weather switch and the most recent Lisbon reading and check time locally. It keeps no weather history. Session titles are hidden by default. Choose carefully before revealing a title on a shared screen.
