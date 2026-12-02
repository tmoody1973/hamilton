# HAMILTON + SimSup: Project Brief

Kiroween 2026 hackathon entry. Category: Resurrection. Submission deadline: Dec 4, 2026, 2:00 PM PT.

This brief is the source of truth for Kiro. The full write-up, build guide and 1969 explainer live in Claude Docs; this file condenses what the code needs.

## One line

Apollo 11's computer survived overload in 1969. HAMILTON gives AI agent teams the same moves.

## The promise (never reword this)

"Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost."

## What we're building

| Piece | What it is |
| --- | --- |
| HAMILTON | A scheduler that AI agents check in with. It decides who works on what by priority, pauses low-priority work under overload, records save points so a crashed agent resumes, and raises plain-English alarms. |
| SimSup | A failure injector named after Apollo's simulation supervisors. It floods, crashes and feeds bad data to HAMILTON on demand. Its scenarios double as the test suite. |
| Dashboard | A web page showing HAMILTON's job board live. |
| App 1 | The Mission Desk (the opening act): a short game where the player makes the GO or ABORT call on 1969 alarms by hand, ending with a bridge to HAMILTON. Its second screen, if Test 2 passed, is the Referee: the real Apollo 11 software in a browser emulator takes the 1969 overload, HAMILTON takes the same load, and a scoreboard compares their decisions. |
| App 2 | Kiro coding agents (run with Kiro Crew) sharing a backlog, checking in with HAMILTON over MCP. |

Positioning: HAMILTON is an add-on to Kiro Crew, not a rival, and it ships as a Crew App. The pitch: **Crew makes extra work wait safely; HAMILTON decides what goes first, the way Apollo did.**

What Crew already does (checked Nov 9, 2026 from Crew's docs and GitHub; re-check per HANDOFF.md section 3b): caps how many agents run and queues the extras, defers or refuses new work when memory is critically low, brings queued subagents and Task Runner steps back after a Gateway restart, and warns when an agent stalls. Crew's team has also tested its queue with a 2,000-task simulated overload. So do NOT pitch HAMILTON on queueing, restart survival or "work is never lost" alone; Crew covers much of that.

What HAMILTON adds (the first two are believed missing from Crew but unverified): priority across a shared backlog, pausing a running low-priority task to make room for an urgent one when every agent is busy, finished steps that never run twice, plain-English alarms that say why work is waiting, and decisions checked against the real 1969 code (the Referee). It is a scheduler agents check in with, not a framework you rewrite your code into, so it also works beside Temporal or LangGraph. Do not build adapters for those tools.

Evidence the problem is real (public reports; cite them in the write-up, and note there is no published figure for how often overload happens):

- Work dropped under overload, and restarts forgetting running and queued work: https://github.com/kirodotdev/KiroCrew/pull/10521
- One task re-run four extra times, hours after it had finished: https://github.com/kirodotdev/KiroCrew/issues/15615
- More than two subagents throttling each other; one chat's burst starving another's: https://github.com/kirodotdev/KiroCrew/issues/16480
- Subagents queued forever on a 16 GB Mac with no reason shown: https://github.com/kirodotdev/KiroCrew/issues/14592
- A rate-limit crash two hours into a spec run in the Kiro IDE: Kiro issue #7289

The three consequences to name in the pitch, in this order: the urgent job waits behind junk; a crash erases progress; a finished step gets done twice.

Prior art: open-source coordination servers already offer task claims, heartbeats and checkpoints (for example Rhizome MCP, Concurrent Agent MCP, agent-tasks). Credit them in the README. HAMILTON's difference is choosing what goes first under overload, and checking those choices against the 1969 code, so the demo must show both.

Works with any agent team: Crew users install the Crew App; any MCP agent adds one MCP entry plus a short instruction; developers' own agentic apps (support desks, incident response, pipelines) call HAMILTON from their worker loop or import it as a package, saving progress before and after every step that changes the outside world (refunds, emails, deploys).

## The four moves, 1969 to 2026

| Move | Apollo 11 (`reference/apollo-11/Luminary099/`) | HAMILTON |
| --- | --- | --- |
| Know what matters most | `EXECUTIVE.agc`: jobs run in priority order | Tasks are critical, normal or can wait; the most important runs next |
| Shed load, don't drop it | `EXECUTIVE.agc`: no free slot raises alarm 1202 (lines 207-208) or 1201 (lines 146-147) via BAILOUT1 | When slots are full, low-priority work is paused, never dropped |
| Save progress | `RESTART_TABLES.agc`, `RESTARTS_ROUTINE.agc`, `FRESH_START_AND_RESTART.agc` | Save points tied to git commits; crashed agents resume from the last one |
| Raise a clear alarm | `ALARM_AND_ABORT.agc`, `DISPLAY_INTERFACE_ROUTINES.agc` | One plain-English sentence on the dashboard and to the developer |

One deliberate upgrade: after a restart, Apollo did not bring back the work that had filled its slots (see the open question under "Alarm reference" on what that work was). HAMILTON pauses low-priority work instead, because real backlog tasks still need doing.

## Repo layout

```text
packages/hamilton/       engine: plain TypeScript, no AI calls, SQLite board
packages/hamilton-mcp/   one shared MCP service over HTTP, plus a board event stream
packages/simsup/         failure scenarios (JSON files in scenarios/) and the report
packages/dashboard/      the job board web page (live and replay)
apps/apollo/             App 1
apps/kiro-agents/        App 2: sample-app/ (with its own .kiro), backlog.json, replay mode
reference/apollo-11/     the 1969 source, read-only
docs/                    this starter pack and build-log.md
```

Stack: TypeScript on Node, pnpm workspaces, Vitest, a property-based testing library, SQLite, the official MCP TypeScript SDK, Vite + React for web pages.

## Data model (starting point)

- **Task:** id, title, priority (`critical` | `normal` | `can_wait`), status (`waiting` | `running` | `paused` | `held` | `done`), owner agent, enqueued time, completed step IDs, latest save point (step ID, step name, git commit, time).
- **Agent:** name, last check-in time.
- **Capacity:** the number of agents that can hold a task at once (slots).
- **Effective priority:** base priority plus a bonus that grows with time waited (aging), so nothing waits forever.
- **Silence rule:** an agent silent for 2 minutes is treated as crashed; its task becomes `held` and goes back on the board with its save point intact.
- **Off switch:** HAMILTON can run in "off" mode (arrival order, no save points) for the comparison demo.
- **Time:** always passed in, never read from the clock, so tests can replay any moment.

## MCP tools

All agents connect to one shared service at `http://localhost:4141/mcp`. Never start one server per agent: each copy would have its own board. Every tool call counts as a check-in.

| Tool | Plain-English name | Input | Output |
| --- | --- | --- | --- |
| `next_task` | "What should I work on next?" | agent name | the most important open task, or "nothing right now" |
| `save_progress` | "Save my progress" | agent name, task ID, step ID, step name, git commit | "saved" |
| `where_was_i` | "I crashed, where was I?" | agent name | the agent's task, latest save point and completed steps (skip them), or "start fresh" |
| `report_overload` | "I'm overloaded" | agent name, short note, optional reason (`rate_limit` raises alarm 1105) | the alarm raised |

Tool descriptions must be plain English, because agents choose tools by reading them. `where_was_i` must say: "Call this first if you are starting a session and may have been working on something before."

**The interrupt line.** MCP only answers when an agent calls, so HAMILTON can't reach a busy agent by itself. The service also exposes a plain web endpoint, `GET /urgent?agent=<name>`, returning nothing or a switch instruction ("Save your work and switch to Task 13"). A Kiro hook in the sample app calls it after each of the agent's tool calls and passes the answer into the agent's conversation. Fallback if hook output doesn't reach the agent: include the switch instruction in the agent's next MCP response.

**Automatic save points.** A git post-commit hook sends the agent's name, task, commit and step name (from the commit message, e.g. "step: tests written") to HAMILTON, so save points don't depend on the agent remembering.

## Engine requirements (seeds for Kiro specs)

**job-queue**
- WHEN a slot frees up, THE scheduler SHALL give it to the waiting task with the highest effective priority.
- WHEN a task waits, THE scheduler SHALL raise its effective priority over time.
- THE scheduler SHALL never let one task be held by two agents.
- WHEN HAMILTON restarts, THE scheduler SHALL restore every task, owner and save point from SQLite.

**load-shedding**
- WHEN every slot is full and a more important task arrives, THE scheduler SHALL pick the lowest-priority running task, flag its agent to save and switch at its next check-in, mark that task paused with its save point, and raise an overload alarm (code 1202).
- WHEN room frees up, THE scheduler SHALL resume paused tasks; paused tasks are never dropped.

**save-and-resume**
- WHEN an agent saves progress, THE scheduler SHALL store the step as the task's latest save point and mark the step done.
- WHEN an agent asks where it was, THE scheduler SHALL return its task, latest save point and completed steps.
- WHEN an agent has not checked in for 2 minutes, THE scheduler SHALL mark it crashed and offer its task to another agent.

**alarms**
- WHEN HAMILTON intervenes, THE system SHALL produce one short plain-English sentence that says what it did and whether it is safe to keep going. Example: "Backlog 3x normal. 22 low-priority tasks paused. Security fix in progress."

- EVERY alarm SHALL carry one of three levels, copied from how the 1969 list tagged its codes: **noted** (a light came on, work carries on), **recovered** (HAMILTON restarted or reshuffled work and the important jobs kept going; this is what 1201, 1202 and 1203 were), or **stopped** (work has halted and needs a person).
- WHEN a save point cannot be read or does not match the board, THE scheduler SHALL raise alarm 1107, discard that save point, and restart the task from its last good save point or from the beginning. It never resumes from a save point it can't trust.
- WHEN an agent reports that its AI service or a tool refused it for sending too much too fast, THE scheduler SHALL raise alarm 1105 and stop handing that agent new work until it checks in again.

## Alarm reference (our version of Garman's cheat sheet)

In 1969, flight controller Jack Garman kept a handwritten list of every alarm code and what to do about each. HAMILTON ships the same idea as a dashboard page: code, plain meaning, level, what to do.

The 1969 meanings below come from the alarm list in `reference/apollo-11/Luminary099/ASSEMBLY_AND_OPERATION_INFORMATION.agc`. **Kiro: open that file and confirm each code's exact wording before using it; correct this table if it differs.** The 1210 and 0214 rows are from memory and are the least certain.

| Code | 1969 meaning | HAMILTON meaning | Level | What to do | Build it? |
| --- | --- | --- | --- | --- | --- |
| 1202 | Executive overflow, no core sets (job slots) | Every agent is busy and more important work arrived | Recovered | Nothing. Routine work is paused and saved. | Must ship |
| 1107 | Phase table failure, assume memory destroyed | A save point can't be trusted | Recovered | Nothing. The task restarts from the last good save point. | Must ship |
| 1105 | Downlink too fast (1106: uplink too fast) | An agent hit a rate limit ("too many requests") | Noted | Wait. HAMILTON holds that agent's new work. | Must ship |
| 1203 | Waitlist overflow, too many tasks | The backlog is far longer than normal | Recovered | Check whether something is flooding the queue. | Already covered by the backlog alarm |
| 1204 | Negative or zero waitlist call | A task arrived with garbled details | Stopped (that task only) | Fix the task's description. | Already covered by SimSup `bad_data` |
| 1201 | Executive overflow, no VAC areas (scratch space) | The machine has no memory for another agent | Recovered | Close other apps or lower the agent count. | Planned, reference page only |
| 1210 | Two programs using one device at once | Two agents tried to hold the same task | Recovered | Nothing. One agent was sent elsewhere. | Planned, reference page only |
| 0214 | Program using the IMU (navigation sensor) when it is turned off | An agent called a tool that is offline | Noted | Restart the tool. | Planned, reference page only |

Checked Dec 2, 2026 against `ASSEMBLY_AND_OPERATION_INFORMATION.agc` lines 896-1022 ("ALARM CODES FOR LUMINARY"). All eight 1969 meanings match the list (1204's list text is "called with zero or negative delta-time"; 1210 and 0214 are confirmed). One change: the list marks 1201, 1202, 1203 and 1210 with `*`, meaning an abort that results in a software restart, so 1201 and 1203 are now "Recovered" like 1202 (they were "Noted"). 1204 is marked `**` (a more serious abort), which fits "Stopped." 1105, 1107 and 0214 are not abort codes. Source lines: 1202 `EXECUTIVE.agc:207-208`, 1201 `EXECUTIVE.agc:146-147`, 1107 `FRESH_START_AND_RESTART.agc:347-348`.

Rules for the reference page: show all rows, mark the planned ones "planned," and never display a code HAMILTON can't actually raise as if it were live.

**Open question on the history.** Sources disagree about what filled the seven slots. One first-hand account (NASA's Lunar Surface Journal, "Apollo 11 Program Alarms") recalls repeated radar jobs being scheduled. Another account says the radar stole computer time, so normal jobs didn't finish and piled up. Do not state either as fact in the product or the video until Test 2 shows what the slots hold. The Referee mockup currently says "leftover pass that never finished"; treat that label as a placeholder.

## Properties (each one must be a property-based test)

1. Critical work finishes: for any mix of arrivals, slot limits and crash points, every critical task eventually completes.
2. Nothing is lost: every accepted task ends up completed or paused, never missing.
3. Resume never goes backward: after any restart, a task continues from its latest save point.
4. Priority order holds: a task never starts while one with a higher effective priority is waiting.
5. One owner at a time: no task is ever held by two agents.
6. Nothing waits forever: every paused or waiting task eventually runs once the rush ends.
7. Finished steps never repeat: after any crash, a step already marked done is never run again.
8. The board survives HAMILTON: after HAMILTON itself restarts, every task, owner and save point is still there.

## SimSup

Scenarios are small JSON files. Attacks: `flood` (add N tasks at a priority), `urgent` (inject one critical task mid-run while every agent is busy), `crash` (an agent, after N seconds or the moment it saves a given step), `bad_data` (a task with a garbled description), `bad_save` (damage a save point; expect alarm 1107), `rate_limit` (an agent reports "too many requests"; expect alarm 1105), `kill_hamilton` (restart the service mid-run), and `all_at_once`. Each attack can be fired from a dashboard button. Running all scenarios against the engine with scripted agents prints a pass/fail report, with and without HAMILTON.

## Dashboard

Shows every task with priority, owner, status and last save point; an alarm banner; a plain-English check-in log; SimSup buttons; an on/off indicator. Large type, readable in a 1080p screen recording. It can replay a recorded run (that replay is the hosted URL for judges). A crashed agent's card fades to a "ghost" (dashed outline, task held) and returns to full color when it resumes. See `docs/mockups/`.

## App 2: the demo scenario

- Sample to-do app with `backlog.json`: 12 routine tasks (normal or can wait), each a few minutes of agent work. Priorities are labels a person sets in the backlog file. The urgent task is NOT in the starting backlog.
- Three Kiro agents (A, B, C) run with Kiro Crew on `apps/kiro-agents/sample-app`, which has its own `.kiro/` folder: a check-in steering rule, the HAMILTON MCP entry, a start-of-session hook, and the interrupt-line hook; plus the git post-commit hook. Or install the HAMILTON Crew App, which bundles these.
- Script: all three agents take routine tasks (Agent C: Task 12, "Update the README", can wait). SimSup floods 30 routine tasks. SimSup's urgent attack injects Task 13, "Fix: login accepts an empty password" (critical); no agent is free. HAMILTON flags C; C's interrupt hook gets "save and switch to Task 13"; C commits (README save point) and takes the fix. Alarm: "All agents busy. Security fix arrived. Agent C paused 'Update README' (saved) to take it." C commits "step: tests written"; SimSup crashes C on that save; C's card ghosts. A brand-new session asks "where was I?" and continues; the fix's tests go green; the README resumes from its save point. Comparison take: same script with HAMILTON off (the fix sits 43rd in line; the crashed agent starts over).
- Bonus beat: SimSup kills HAMILTON itself mid-run; the board comes back intact from SQLite.
- Replay mode (`pnpm demo:replay`): pretend agents (plain scripts, no AI, no Kiro login) call the four tools and apply prerecorded commits, producing the same board every time.

## App 1, part one: the Mission Desk (added Nov 18)

The opening act. A judge plays a 1969 flight controller, feels how hard the call is for one person with a rulebook, and is then shown HAMILTON making that kind of call for AI agents. Full description, honesty rules and cut order: HANDOFF.md section 6b. Pictures: `docs/mockups/mission-desk/`.

- A web page with no AI and no server, in `apps/apollo/`. It can be hosted as a static site for judges.
- One shift: 11 alarm records, one decision at a time; evidence; RADAR, COMPUTER and CREW checks; a rulebook (six alarm definitions plus mission rules) that covers the evidence while open; one bulletin that changes a rule mid-shift; one timed restart keypad; GO or ABORT; SIGN & FILE (not reversible); up to five procedure citations; a running clock and draining fuel; a phone layout.
- Real: alarm codes, names and source file lines, from `reference/apollo-11/`. Written for the game and labeled so on screen: the rules, bulletin, timings, telemetry and radio text.
- The rulebook reads from the same alarm reference data the engine exports (see "Alarm reference").
- The end-of-shift screen is required: it lines up what the player did with what HAMILTON does and has one button, "Now watch HAMILTON do it," which opens the App 2 replay.
- Controls may use the SPEC-01 component set only if the trial in `docs/spec01-trial-prompt.md` passes, including the license check. Paper pieces are custom.
- Requirement seeds:
  - WHEN an alarm record arrives, THE desk SHALL show its code, 1969 name, origin and source line, and SHALL keep the clock and fuel running.
  - WHILE the rulebook is open, THE desk SHALL cover the evidence and keep the instruments and fuel visible.
  - WHEN the player files a verdict, THE desk SHALL lock it, score it against the rules in force at that moment, and issue a procedure citation if the rules did not support it.
  - WHEN a bulletin takes effect, THE desk SHALL apply its rule to every later record and to none before it.
  - WHILE a restart is in progress, THE desk SHALL disable GO, ABORT and SIGN & FILE.
  - WHEN the shift ends, THE desk SHALL show the end-of-shift screen with the bridge to HAMILTON.
- Properties: a filed verdict never changes; a bulletin never affects a record filed before it; the same shift file and the same inputs always produce the same score.

## App 1, part two: the Referee (only if Test 2 passed)

- The real Apollo 11 lunar module software (Luminary 099, unmodified) runs in a browser emulator. Start with the existing webAGC emulator (GPL; keep it separate and disclosed). A Kiro-built emulator is a stretch goal.
- Stealing computer time, the way the radar did in 1969, makes the original code raise a real 1202. Our code never fakes the alarm.
- A recorder watches the seven job slots and logs each decision: what was kept, set aside and resumed.
- A translation swaps each 1969 job for an agent task with the same priority and arrival time, and HAMILTON takes the same load.
- A scoreboard shows, decision by decision, whether HAMILTON matched. The recorded log is saved in the repo and rerun on every engine change.
- The claim is limited to the Apollo 11 landing overload, and the one planned difference (Apollo discarded junk work; HAMILTON pauses it) is stated on screen.
- If the real 1202 can't be produced (Gate 2 in HANDOFF.md), fall back to a short scripted console scene and say "inspired by."
- Still cut from v1: the AI advisor agents and the `apollo-source` MCP server. The GO / ABORT game is back, in the small form described under the Mission Desk.
- Look: a 1969 console (glowing terminal text, faint scanlines on console screens only). No flicker; effects off for reduced motion. See `docs/mockups/Referee.png`.
- Facts and quotes: `docs/apollo-facts.md`.

## Support-desk demo

A second, scripted demo showing HAMILTON with a different kind of team. No AI: six pretend support agents (scripts) work 40 made-up tickets from `apps/support-desk/tickets.json`. Lockouts and failed payments are critical, billing questions and refunds normal, tagging can wait. A fake payment and email service only writes to `outside-world.log`. SimSup floods the queue, then crashes an agent the moment it saves "refund issued." The replacement sees the refund is done and only sends the reply, so the log shows one refund. With HAMILTON off, it shows two. Property: for any crash point, no ticket is ever refunded twice. Labeled "Simulation: scripted agents" on screen. One day, Nov 28.

## Crew App packaging

HAMILTON ships as a Crew App in its own public repo (`hamilton-crew-app`, same GitHub account) for the Best Kiro Crew App bonus. A Crew App can bundle agents, skills, MCP servers, scheduled jobs, dashboard UI pages and a backend; HAMILTON's app bundles the hamilton-mcp server, a check-in skill, agent configs for A, B and C, the job board as a dashboard page, and the HAMILTON service as its backend. Install from a local path for the demo; an App Store listing (a pull request to Crew's app registry) is optional. Docs: https://kiro.dev/docs/crew/apps/

## What ships (decided Nov 18: everything)

Engine (including alarms 1202, 1107 and 1105 with their three levels), MCP server, SimSup, dashboard with the alarm reference page, App 2 with the interrupt line, replay mode, Crew App packaging, the Mission Desk, the Referee (if Test 2 passed), the support-desk demo and the cross-agent check. All frozen Nov 29; video and write-up Nov 30 to Dec 2; submit Dec 3. The day-by-day schedule, on two parallel tracks, is in HANDOFF.md section 6.

## Rules from the hackathon

- New code only, written during Oct 30 to Dec 4, 2026. Disclose anything pre-existing.
- `/.kiro` at the repo root, committed, never in `.gitignore`.
- Open-source license file, public GitHub repo, setup steps in the README.
- Video under 3 minutes; NASA archival audio only; no copyrighted music.

## Non-goals

- Running the real 1969 software to fly the landing.
- Token budgets for Kiro's agents (HAMILTON can't see their AI usage). Capacity means agents working at once.
- Adapters for Temporal or LangGraph.
- AI-generated voices of real astronauts or controllers.

## Glossary

- **1202 / 1201:** Apollo alarm codes for "executive overflow": no free job slot (core set) / no free scratch area (VAC area).
- **Core set:** one of seven job slots in the Apollo computer.
- **Save point:** a recorded step (with git commit) a task can resume from.
- **Held task:** the task of a crashed agent, kept on the board with its save point until another agent takes it.
- **SimSup:** simulation supervisor; Apollo's trainers who threw failures at Mission Control.
