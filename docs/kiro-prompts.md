# Kiro prompts, in build order

Paste these into Kiro one at a time. After each, review what Kiro did, commit, and add a line to `docs/build-log.md`: what Kiro did, what you changed, which Kiro feature helped. The build log becomes the Kiro write-up.

For spec prompts: in the Kiro panel, create a new Feature spec (Requirements-First), paste the description, then review `requirements.md`, run Analyze Requirements, approve, review `design.md` (check the properties), approve, and run the tasks one at a time.

---

## Week 1: setup and steering

### Prompt 1: scaffold (chat)

```text
Read docs/brief.md and docs/kiro-prompts.md.
Set up this repo as a pnpm TypeScript monorepo with these folders:
packages/hamilton, packages/hamilton-mcp, packages/simsup, packages/dashboard,
apps/apollo, apps/kiro-agents.
Use Vitest for tests and SQLite for HAMILTON's board. Add a README that explains
the project in plain English, and an empty docs/build-log.md.
Do not write any HAMILTON logic yet. Do not add .kiro or reference/ to .gitignore,
and do not change anything inside reference/apollo-11.
```

Then, in the Kiro panel, generate steering docs (product, tech, structure).

### Prompt 2: pin the promise (chat)

```text
Update .kiro/steering/product.md using docs/brief.md. Keep it under 30 lines,
in plain English. It must include this promise word for word:
"Whatever the load and wherever the crash, the critical job finishes and saved
progress is never lost."
It must also say HAMILTON is a scheduler agents check in with, not a framework
people rewrite their code into.
```

### Prompt 3: the rules (chat)

```text
Add these rules to .kiro/steering/tech.md, exactly as written:
- The engine in packages/hamilton is plain TypeScript with no AI calls.
- Time is passed in, never read from the clock, so tests can replay any moment.
- Every engine requirement gets a property-based test.
- HAMILTON's board is stored in SQLite and must survive a restart.
- A step marked done is never run again.
```

### Prompt 4: the Apollo map (chat)

```text
Read reference/apollo-11/Luminary099. Write .kiro/steering/apollo-map.md with
inclusion: fileMatch and fileMatchPattern "packages/hamilton/**".
For each HAMILTON behavior (priority jobs, overload alarm, restart, save points,
scheduled work), name the Apollo file and the routine or line it comes from, and
state the rule in one plain sentence. Only cite files and lines you have opened.
Add: when code copies one of these rules, add a comment naming the Apollo file.
```

Spot-check every citation. Already confirmed: EXECUTIVE.agc lines 207-208 (1202) and 146-147 (1201).

### Prompt 5: plain-English alarms (chat)

```text
Write .kiro/steering/plain-english.md with inclusion: fileMatch and
fileMatchPattern "packages/**/alarm*". Rule: every alarm is one short sentence a
non-engineer understands, says what HAMILTON did, and says whether it is safe to
keep going. Example: "Backlog 3x normal. 22 low-priority tasks paused. Security
fix in progress."
```

### Prompt 6: first hooks (chat)

```text
Create two hooks in .kiro/hooks/:
1. test-engine-on-save: when a .ts file in packages/hamilton/ is saved, run
   "pnpm --filter hamilton test" (timeout 120 seconds).
2. protect-apollo-source: before any tool writes a file, block the write if the
   path is inside reference/apollo-11/ (the command exits with code 2).
```

### Prompt 7: spike the interrupt line (chat), the riskiest unknown, test it in week 1

```text
In a scratch folder, create a Kiro hook with trigger PostToolUse whose command runs
a tiny script that prints "HAMILTON says: save your work and switch to Task 13."
Then give the agent a small task that uses a few tools. Tell me whether the
printed text reached the agent's conversation, and show me what Kiro sent the
script on STDIN.
```

If the text reaches the agent, the interrupt line works as designed. If not, try it in Kiro Crew and the CLI. As a last resort, HAMILTON puts the switch instruction in the agent's next MCP response. Note the result in the build log either way.

### Spec 1: job-queue

```text
HAMILTON's job queue, in packages/hamilton. Tasks have a priority: critical,
normal or can wait. There are a limited number of slots (agents working at once).
When a slot frees up, the waiting task with the highest effective priority runs
next. Effective priority is the base priority plus a bonus that grows the longer
a task waits, so nothing waits forever. An agent can hold only one task, and a
task only one agent. The board is stored in SQLite and survives a restart of
HAMILTON itself. Time is passed in, never read from the clock.
Properties to test: priority order holds; one owner at a time; nothing waits
forever; the board survives HAMILTON.
```

### Spec 2: load-shedding

```text
HAMILTON's load shedding, in packages/hamilton. When every slot is full and a more
important task arrives, pick the lowest-priority running task, flag its agent to
save its work and switch at its next check-in, mark that task paused with its save
point, give the agent the urgent task, and raise an overload alarm with code 1202. Paused tasks are never dropped; they resume when
there is room. There is also an "off" mode for comparison: tasks are handed out
in arrival order and nothing is paused.
Properties to test: critical work finishes for any mix of arrivals and slot
limits; nothing is lost.
```

## Week 2: save points, alarms, MCP

### Spec 3: save-and-resume

```text
HAMILTON's save points, in packages/hamilton. An agent saves progress on its task
with a step ID, a step name and an optional git commit; the step is marked done.
When an agent asks where it was, return its task, the latest save point and the
list of completed steps, so it never repeats a finished step. An agent silent for
2 minutes is treated as crashed: its task becomes "held" and goes back on the
board with its save point intact, ready for another agent. If a save point can't
be read or doesn't match the board, never resume from it: discard it, restart the
task from its last good save point (or the beginning), and raise alarm 1107. In
"off" mode, save points are ignored.
Properties to test: resume never goes backward; finished steps never repeat;
critical work finishes for any crash point; a damaged save point is never resumed
from.
```

### Spec 4: alarms

```text
HAMILTON's alarms, in packages/hamilton. First read the "Alarm reference" section
of docs/brief.md, then open
reference/apollo-11/Luminary099/ASSEMBLY_AND_OPERATION_INFORMATION.agc, find the
1969 alarm code list, and check the table's 1969 meanings against it. Correct the
table where it differs and tell me what changed before writing requirements.

Every intervention (pausing work, treating an agent as crashed, restarting,
resuming) produces one alarm with four parts: a code, one short plain-English
sentence saying what HAMILTON did, a level, and what the person should do. The
three levels: "noted" (work carries on), "recovered" (HAMILTON reshuffled or
restarted work and the important jobs kept going), "stopped" (work has halted and
needs a person). Build three codes now: 1202 (every agent busy and more important
work arrived; recovered), 1107 (a save point can't be trusted; recovered), and
1105 (an agent reported a rate limit, "too many requests"; noted; stop handing
that agent new work until it checks in again). An agent reports a rate limit
through the report_overload tool with the reason "rate_limit".

Also export the full alarm reference (all rows in the brief's table, each marked
"live" or "planned") as data the dashboard can show. Never raise a code marked
planned. Follow .kiro/steering/plain-english.md. Alarms go to an event stream the
dashboard reads.
Properties to test: every alarm has all four parts; a "stopped" alarm is never
raised while the task it names is still running; 1105 is always followed by no
new work for that agent until its next check-in.
```

### Spec 5: mcp-server

```text
Expose the HAMILTON engine as an MCP server in packages/hamilton-mcp, using the
official MCP TypeScript SDK over HTTP at http://localhost:4141/mcp. Run it as ONE
shared service that every agent connects to by URL. Four tools: next_task,
save_progress, where_was_i, report_overload, with inputs and outputs as in
docs/brief.md. report_overload also takes an optional reason; "rate_limit" raises
alarm 1105. Every tool call counts as a check-in for that agent. Write tool
descriptions in plain English, because agents choose tools by reading them;
where_was_i says "Call this first if you are starting a session and may have
been working on something before." The same service streams board changes to
the dashboard. Also expose two plain web endpoints for hooks: GET /urgent?agent=<name>
returns nothing or the switch instruction for that agent ("Save your work and
switch to Task 13"); POST /save-point records a save point from a git commit
(agent, task, commit, step name). Add a "pnpm hamilton serve" script.
```

Test inside Kiro: add the server in `.kiro/settings/mcp.json` with `"url": "http://localhost:4141/mcp"`, then in chat: "Ask HAMILTON what I should work on next." Then "Save my progress: tests written," start a new session, and ask "Where was I?"

## Week 3: SimSup, dashboard, sample app

### Spec 6: simsup

```text
SimSup, in packages/simsup, runs failure scenarios against HAMILTON. Each scenario
is a small JSON file in scenarios/. Attacks: flood (add N tasks at a priority),
urgent (inject one critical task mid-run while every agent is busy), crash (an agent, either after N seconds or the moment it saves a given step),
bad_data (a task with a garbled description), bad_save (damage one task's latest
save point, which must produce alarm 1107 and a clean restart of that task),
rate_limit (an agent reports "too many requests", which must produce alarm 1105),
kill_hamilton (restart the service mid-run), and all_at_once. Each attack can be fired from the dashboard. Running
every scenario against the engine with scripted agents prints a pass/fail report,
once with HAMILTON on and once off.
```

Then add a hook: when a file in `packages/simsup/scenarios/` is saved, run all scenarios and update the report.

### Spec 7: dashboard

```text
The dashboard, in packages/dashboard (Vite + React). It shows HAMILTON's board
live: every task with its priority, the agent holding it, its status and last
save point; an alarm banner showing each alarm's code, sentence and level (noted,
recovered or stopped); a plain-English check-in log; SimSup's buttons; and
an indicator showing whether HAMILTON is on or off. Add an "Alarm reference" page:
our version of the 1969 flight controller's cheat sheet, one row per code with its
1969 meaning, what it means for agents, its level and what to do, with planned
codes clearly marked "planned". A crashed agent's card fades
to a "ghost" (dashed outline, task held) and returns to full color when it
resumes. Large type, readable in a 1080p screen recording. It can also replay a
recorded run from a file. Match the look in docs/mockups/ (KiroAgents and
Transition screens).
```

Attach the PNGs from `docs/mockups/` to this chat so Kiro designs from them.

### Prompt: the sample app (chat)

```text
In apps/kiro-agents/sample-app, create a deliberately small to-do app with a
login, plus backlog.json with 12 routine coding tasks, each a few minutes of work,
marked normal or can wait (Task 12, "Update the README", is can wait). Do NOT put
the urgent task in the backlog: SimSup's urgent attack injects Task 13, "Fix: login
accepts an empty password" (critical), mid-run. Then give sample-app its own .kiro
folder:
- .kiro/steering/hamilton-checkin.md (inclusion: always): at the start of every
  session call where_was_i; if it returns a task, check out its commit and
  continue; otherwise call next_task and work only on that task; after each
  milestone (plan written, tests written, tests passing) commit and call
  save_progress with the step ID, name and commit; if overloaded call
  report_overload; when done, save the step "done" and call next_task again.
- .kiro/settings/mcp.json with the HAMILTON entry (url http://localhost:4141/mcp,
  autoApprove for the four tools).
- .kiro/hooks/check-in.json: on session start, an agent prompt telling the agent
  to call where_was_i first.
- .kiro/hooks/ask-hamilton.json: trigger PostToolUse, command runs
  scripts/ask-hamilton.mjs, which reads the session details from STDIN, calls
  HAMILTON's GET /urgent?agent=<name>, and prints the answer (timeout 5 seconds).
- scripts/save-point.mjs and scripts/install-git-hooks.sh: a git post-commit hook
  that sends the agent name, task, commit and step name (from a commit message line
  like "step: tests written") to HAMILTON's POST /save-point.
Each agent (A, B, C) needs a stable name both scripts can read.
```

Check the session-start trigger name in Kiro's hooks docs for the surface you film (IDE and Crew: Session Start; CLI: Agent Spawn).

## Week 4: rehearsal, replay, App 1 begins

### Prompt: replay mode (chat)

```text
Add "pnpm demo:replay" in apps/kiro-agents: pretend agents (plain scripts, no AI,
no Kiro login) that run the demo scenario from docs/brief.md by calling the four
MCP tools and applying prerecorded commits. It must produce the same board every
time and work on a clean machine.
```

### Prompt: package HAMILTON as a Crew App (chat)

```text
Read docs/brief.md and Kiro Crew's app docs (Build your first app and the manifest
reference at https://kiro.dev/docs/crew/apps/). In a new folder that will become
the public repo hamilton-crew-app, create a Crew App named hamilton whose app.json
bundles: the hamilton-mcp server, a skill with the check-in rule, agent configs for
Agents A, B and C, a dashboard page showing HAMILTON's job board, and the HAMILTON
service as its backend. Check every manifest field against the reference. Install it
from a local path and confirm it appears in Crew's sidebar.
```

Write the short Crew App write-up for the bonus from the build log.

### Spec: support-desk demo (one day, Nov 28)

```text
Add a support-desk demo in apps/support-desk. It uses no AI.
- tickets.json: 40 made-up tickets with a type and a priority (critical, normal, can wait).
- Pretend agents: scripts that call HAMILTON's four tools, work through each
  ticket's steps with a short delay, and save progress after every step.
- A fake payment and email service that only append to outside-world.log.
- A SimSup scenario: flood the queue, then crash the agent on a chosen refund
  ticket the moment it saves "refund issued".
- The dashboard shows tickets instead of coding tasks, plus a panel with the
  refund log. Label the page "Simulation: scripted agents".
- "pnpm demo:support" runs it with HAMILTON on; "pnpm demo:support --off" runs
  it with HAMILTON off.
Property to test: for any crash point, no ticket is ever refunded twice.
```

Then the 20-minute cross-agent check: connect one non-Kiro agent that supports MCP to the running HAMILTON service, have it ask for a task, and record the screen.

### v2 change: App 1 is now the Referee

Skip Specs 8 to 11 below; they describe the old mission-control game. Only build the Referee if Gate 2 in HANDOFF.md passed. Use this spec instead:

```text
In apps/apollo, build the Referee page described in docs/brief.md. Left side: the
real Luminary 099 program running in the emulator chosen in Gate 2, with a slider
that steals computer time until the original code raises alarm 1202. A recorder
logs each change in the seven job slots and each restart. Right side: HAMILTON
takes the same load, translated into agent tasks with the same priorities and
arrival times. A scoreboard reports match or mismatch per decision. Save the
recorded log in the repo and add a test that replays it against the engine.
State on screen that the claim covers the Apollo 11 landing overload only.
Match docs/mockups/Referee.png. Never fake the alarm in our own code.
```

Then add a hook: when a file in packages/hamilton/ is saved, rerun the Referee comparison test.

### Spec 8: descent-model (App 1)

```text
In apps/apollo, a simple model of the final lunar descent: altitude, speed and
fuel over time, starting at 33,500 ft in program 63. Not real physics; believable
numbers that move. Time is passed in.
```

### Spec 9: landing-jobs (App 1)

```text
In apps/apollo, the game's computer jobs run through the HAMILTON engine package:
landing guidance (critical), engine throttle (critical), crew display (normal),
radar data (can wait). A SimSup radar flood fills every slot and triggers alarm
1202, which pauses radar data and keeps landing guidance running. Use the facts
in docs/apollo-facts.md.
```

## Week 5: App 1 finish, video, submit

### Spec 10: mission-control-ui (App 1)

```text
In apps/apollo, the mission control screen from docs/mockups/ (Apollo screen): an
alarm banner, a DSKY with seven-segment digits showing PROG, VERB and NOUN and an
amber PROG lamp, HAMILTON's job board in a 1969 console style, a 20-second
GO / NO-GO clock with real buttons, and a proof panel quoting the real Apollo code.
Console screens get a soft glow and faint scanlines; controls and explanations
stay in plain modern type. No flicker; turn effects off for reduced motion.
```

### Spec 11: controller-agents (App 1)

```text
In apps/apollo, two advisor agents, Guidance and Systems, each give one sentence
of advice during the alarm and cite the Apollo file and line behind it. Add a
small MCP server, apollo-source, over reference/apollo-11 with two tools: search
the code, and get specific lines. With no AI key set, use prewritten advice with
real citations from docs/apollo-facts.md.
```

Then add a hook: when a file in `apps/apollo/` is saved, ask Kiro to confirm every cited Apollo file and line exists.

### Last prompt: the Kiro write-up (chat)

```text
Read docs/build-log.md and the .kiro folder. Draft the hackathon's "How Kiro was
used" write-up: which Kiro surfaces we used and how they differed, the hooks and
what they automated, how the specs were structured, which steering made the
biggest difference, how MCP extended Kiro, which bugs property-based tests caught
that unit tests missed, and any Powers. Use real examples from the log only.
```


## Added Nov 18: the Mission Desk (the opening act)

Read HANDOFF.md section 6b first. This runs on Track B of the schedule in HANDOFF.md section 6, in its own Kiro session and git branch, alongside the engine work. Until the engine exports its alarm reference, read alarm definitions from a stand-in file with the same shape. Attach the three pictures in `docs/mockups/mission-desk/` to the chat.

### Spec: mission-desk

```text
The Mission Desk, in apps/apollo (Vite + React, no AI, no server). A short game:
the player is a flight controller during the Apollo 11 landing and makes the GO
or ABORT call on alarm records, one at a time, while a clock runs and fuel
drains. Read HANDOFF.md section 6b and the "Mission Desk" part of docs/brief.md,
and match the pictures in docs/mockups/mission-desk/.

One shift is a data file (shift-01.json) of 11 alarm records. Each record has a
real alarm code, its 1969 name and the file and line it comes from in
reference/apollo-11/ (look these up; never invent one), plus authored evidence:
seconds since the same code last appeared, guidance status, and which of the
RADAR, COMPUTER and CREW checks are available. The shift file also holds the
mission rules, one bulletin that changes a rule partway through, and one timed
restart where the player keys a program number on a keypad.

The player can open a rulebook (six alarm definitions and the current rules);
while it is open it covers the evidence but not the instruments or fuel. The
rulebook's alarm definitions come from the alarm reference data exported by
packages/hamilton, not from a second copy. The player selects GO or ABORT
(reversible), then SIGN & FILE (not reversible). A verdict the rules in force
did not support earns a procedure citation; five end the shift.

When the shift ends, show the end-of-shift screen: calls made, time taken,
citations, the table in HANDOFF.md section 6b lining up what the player did
with what HAMILTON does, and one button, "Now watch HAMILTON do it," that opens
the App 2 replay.

Every screen labels what is authored: rules, bulletin, timings, telemetry and
radio text. Footer: "Authored scenario. Illustrative telemetry. Not affiliated
with NASA." Sound off by default with one visible switch; captions always on;
every control usable from the keyboard; a phone layout.

Build order: first make ONE record work end to end (arrive, inspect, consult,
select, sign) and show me. Then the other ten, the bulletin, the restart keypad,
the end-of-shift screen, and the phone layout last.

Properties to test: a filed verdict never changes; a bulletin never affects a
record filed before it took effect; the same shift file and the same inputs
always give the same score; every alarm code in a shift file exists in the
alarm reference data.
```

Then add a hook: when a file in `apps/apollo/shifts/` is saved, check that every alarm code and source line in it exists in `reference/apollo-11/`.

Controls: if the trial in `docs/spec01-trial-prompt.md` passed, tell Kiro to use those components for keys, switches and readouts. If it hasn't been run or it failed, use plain accessible buttons.
