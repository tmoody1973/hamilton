# HAMILTON

> Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost.

**It's 2 a.m. You left three AI agents working on your app. A security fix comes in, and every agent is busy.** Without a scheduler, the fix waits behind thirty routine tasks, and if an agent crashes it starts over. With HAMILTON, the least important task is paused with its progress saved, the fix starts at the agent's next check-in, and nothing is lost.

Margaret Hamilton's team solved this in 1969: minutes before Apollo 11 landed, its overloaded computer raised alarm 1202, dropped the less important jobs and kept steering. HAMILTON gives AI agent teams the same moves. It's a scheduling layer that agents check in with over MCP. It works with Kiro and Kiro Crew, and installs into Crew as an app.

**And it's checked against the real thing.** We ran the original Apollo 11 lunar module software in an emulator, overloaded it until it raised its own 1202, and scored HAMILTON's decisions against it (the [Referee](https://hamilton-green-five.vercel.app/#/referee)).

**Try it:** https://hamilton-green-five.vercel.app · **Connect your agents:** [/#/use](https://hamilton-green-five.vercel.app/#/use) · **Kiro Crew app:** [hamilton-crew-app](https://github.com/tmoody1973/hamilton-crew-app)

Built for the Kiroween 2026 hackathon (Resurrection category), entirely in Kiro. How: [docs/kiro-writeup.md](docs/kiro-writeup.md).

## The name

Named for Margaret Hamilton (1936–2026). She led the team at the MIT Instrumentation Laboratory that wrote Apollo's on-board flight software, and she is credited with naming the discipline of software engineering. Her team's error detection and recovery is why the 1202 alarms during the Apollo 11 landing did not end it. The recovery included restarts from a safe place and the priority displays: the software dropped lower-priority work and kept the landing going. She died on September 30, 2026. J. Halcombe Laning designed the Executive that scheduled Apollo's jobs. HAMILTON is a tribute and is not affiliated with her family, her company or NASA. Source: [Wikipedia](https://en.wikipedia.org/wiki/Margaret_Hamilton_(software_engineer)).

## What HAMILTON does

HAMILTON is a scheduler that agents check in with. It is not a framework you rewrite your code into. Agents call five MCP tools:

| Tool | What the agent is asking |
| --- | --- |
| `next_task` | "What should I work on?" |
| `save_progress` | "I finished this step" (optionally with a git commit) |
| `where_was_i` | "I just started. Was I in the middle of something?" |
| `report_overload` | "A service told me *too many requests*." |
| `start_step` | "I'm about to do something outside the code (a refund, an email, a deploy)." Returns an idempotency key that stays the same if the step is retried. |

From those calls it makes four moves:

- **Urgent work runs first.** When every agent is busy and more important work arrives, the least important running task is paused with its progress saved. Its agent is told "Save your work and switch to Task N", and alarm **1202** fires (recovered). Work that cannot pause anything waits its turn, and HAMILTON says so once per overload. The 1969 Executive did the same for any job request with no free slot.
- **Crashes lose nothing.** An agent that goes silent has its task held for it. A new session asks "where was I?" and skips every saved step. A step marked done is never run again.
- **Bad save points are caught.** Each save point is checksummed. One that can't be trusted is dropped, and the task restarts from the last good one. Alarm **1107** fires (recovered).
- **Rate limits are respected.** An agent told "too many requests" gets no new work for at least 30 seconds. Alarm **1105** fires (noted).

Every alarm is one plain sentence with a level (`noted`, `recovered`, `stopped`) and a "what to do" line. The board lives in SQLite and survives a restart of HAMILTON itself.

**How it fits with Kiro Crew:** Crew already makes extra work wait safely and survives restarts ([docs/crew-check.md](docs/crew-check.md)). HAMILTON adds the part Apollo had: deciding what goes first. In Crew 0.14.1's source, waiting work runs mostly in arrival order, with a fast lane for a waiting person and a manual `steer` interrupt. It has no task importance levels and no saved progress for interrupted work.

## Try it

**Online, no install:** https://hamilton-green-five.vercel.app
- The front door, with three ways in: `/`
- The Mission Desk game: [`/#/desk`](https://hamilton-green-five.vercel.app/#/desk)
- The Referee: [`/#/referee`](https://hamilton-green-five.vercel.app/#/referee)
- The job board replaying the recorded demo run (scripted agents): [`/board/`](https://hamilton-green-five.vercel.app/board/?replay=./recordings/app2-demo.json)

These pages need no server.

**A live HAMILTON service:** `https://hamilton.moodyco.dev` (MCP at `/mcp`). Watch it on the job board: [live board](https://hamilton-green-five.vercel.app/board/?api=https://hamilton.moodyco.dev). Reading the board is open to anyone; adding tasks and connecting agents need the write token, so this one is for our demos. To connect your own agents, run your own in two minutes (below). The board clears itself after an hour of no activity.

**On your machine:**

Needs Node 22.5 or newer and pnpm.

```bash
git clone --recurse-submodules https://github.com/tmoody1973/hamilton.git
cd hamilton
pnpm install
pnpm test                       # about 310 tests, including 24 property-based tests
```

| To see | Run |
| --- | --- |
| The Mission Desk game and the Referee | `pnpm --filter apollo dev`, then open http://localhost:5174 (the Referee is at `#/referee`) |
| HAMILTON's service (MCP at `/mcp`) | `pnpm hamilton serve` → http://localhost:4141 |
| The job board | `pnpm --filter dashboard dev` (live, or a recorded replay with no server) |
| Three scripted agents in a crisis | `pnpm demo:replay` (add `--off` for the same run with HAMILTON off) |
| SimSup's failure scenarios | `pnpm --filter simsup report` → `packages/simsup/report.md` |

### The command-line tool (`hamilton add`, `hamilton status`)

Put work on the board and see what's happening from a terminal, without an agent. It talks to a running HAMILTON over HTTP, the same way agents do, so the job board updates as you type.

**Install:** nothing extra. It comes with the repo. After the setup above (`git clone`, `pnpm install`), run it from the HAMILTON folder. The `-s` in `pnpm -s` stops pnpm from printing its own lines around the answer.

**Start HAMILTON first** (in its own terminal):

```bash
pnpm hamilton serve        # or just: pnpm hamilton
```

**Add a task:**

```bash
pnpm -s hamilton add "<title>" [--priority critical|normal|can_wait] [--id <id>]
```

- Put the title in quotes.
- `--priority` (or `-p`) is `critical`, `normal` or `can_wait`. The default is `normal`.
- `--id` is optional. Without it, the tool makes one up (`cli-` and a few letters and numbers). Use your own id (an issue number, say) when you want to refer to the task later.

**See the board:**

```bash
pnpm -s hamilton status
```

**Example.** One agent is busy with routine work when a security fix comes in. This is real output:

```text
$ pnpm -s hamilton add "Update the README" --priority can_wait --id 14
Added task 14 "Update the README" as can wait. It is waiting in line.

$ pnpm -s hamilton add "Fix: login accepts an empty password" --priority critical --id 13
Added task 13 "Fix: login accepts an empty password" as critical. Every agent is busy, so it goes to Agent A at its next check-in, and Agent A's current task is paused with its progress saved.

$ pnpm -s hamilton status
HAMILTON is on. 1 of 1 agents working.

Working now:
  Agent A: 14 "Update the README" (can wait)

Next in line:
  13 "Fix: login accepts an empty password" (critical, waiting, goes to Agent A at its next check-in)

Done: 0.

Latest alarms:
  1202: All agents busy. "Fix: login accepts an empty password" arrived. Agent A will pause "Update the README" (progress saved) to take it. Safe to keep going.
```

**Point it at another HAMILTON** with two settings:

| Setting | What it is | Default |
| --- | --- | --- |
| `HAMILTON_URL` | The HAMILTON to talk to | `http://localhost:4141` |
| `HAMILTON_TOKEN` | The write token, if that HAMILTON has one. Only `add` needs it. | none |

```bash
HAMILTON_URL=https://hamilton.moodyco.dev pnpm -s hamilton status
HAMILTON_URL=https://hamilton.moodyco.dev HAMILTON_TOKEN=<token> pnpm -s hamilton add "Write a hello note"
```

In Kiro Crew, the HAMILTON app's service runs at `http://127.0.0.1:9141`.

**Keeping the token safe:** the token is sent only over `https` or to your own computer (`localhost`). `status` never sends it, because reading the board is open. A password inside `HAMILTON_URL` is never printed. Each request gives up after 10 seconds.

**When something goes wrong:**

| It says | What to do |
| --- | --- |
| `Can't reach HAMILTON at … Is it running?` | Start it with `pnpm hamilton serve`, or check `HAMILTON_URL`. |
| `HAMILTON refused: this service needs the write token.` | Set `HAMILTON_TOKEN`. |
| `Not added: Task 13 is already on the board.` | Use a different `--id`. HAMILTON's own reason is always passed on. |
| `--priority must be one of: critical, normal, can_wait.` | Fix the option. Nothing was sent. |
| `Not sent: … is plain http to another machine…` | Use an `https` address for a remote HAMILTON. |

It exits with 0 when it worked, 1 when HAMILTON couldn't do it, and 2 for a mistake in the command, so scripts and hooks can check.

**In a Kiro hook.** The sample app has one built on this ([`file-failing-tests.json`](apps/kiro-agents/sample-app/.kiro/hooks/file-failing-tests.json)). When you save a source or test file, it runs the tests. If any fail, it runs `hamilton add` to file one critical task, so the next agent to check in fixes the tests before its routine work. While that task is open, saving again files nothing, even after some of the tests are fixed. Open `apps/kiro-agents/sample-app` as its own Kiro workspace to use it.

### With the Kiro CLI (Kiro in a terminal)

The [Kiro CLI](https://kiro.dev/docs/cli/setup) and HAMILTON's command-line tool fit together: Kiro agents work in terminals, and you add urgent work and watch the board from a terminal too.

> **Tested Dec 3, 2026 with Kiro CLI 3.8.1:** steps 1 and 3. `kiro-cli mcp add` connected a Kiro CLI agent to HAMILTON. Asked in chat, it called `next_task`, wrote the file, and saved the task done. The board logged "Agent A started" and "Agent A finished". **Not tested yet:** `!` commands inside the chat, unattended runs (step 4), the switch message reaching a Kiro CLI agent, and hooks. Those parts come from the Kiro CLI docs.

**1. Connect Kiro to HAMILTON** (from your project folder, with `pnpm hamilton serve` running in the HAMILTON folder):

```bash
kiro-cli mcp add --name hamilton --url http://localhost:4141/mcp --scope workspace
```

This writes `.kiro/settings/mcp.json`, the same file the Kiro IDE reads, so one setup works for both. For a HAMILTON with a write token, add the header in that file instead (the command has no header option):

```json
{ "mcpServers": { "hamilton": { "url": "https://hamilton.moodyco.dev/mcp", "headers": { "Authorization": "Bearer ${HAMILTON_TOKEN}" } } } }
```

The Kiro CLI doesn't read `.env` files, so `export HAMILTON_TOKEN=…` in the shell first.

**2. Give the agent the check-in routine.** Copy [`SKILL.md`](apps/crew-app/skills/hamilton-checkin/SKILL.md) to `.kiro/steering/hamilton-checkin.md`. Steering files are read by the Kiro CLI as well as the IDE.

**3. Work in a chat, and use HAMILTON without leaving it.** Start `kiro-cli chat`. A line that starts with `!` runs a shell command directly. `pnpm -s hamilton` works only in the HAMILTON folder, so from your project folder use `pnpm -s -C path/to/hamilton hamilton …`:

```text
> Check in with HAMILTON as Agent A and work on what it gives you.
> !pnpm -s -C ~/hamilton hamilton add "Fix: login accepts an empty password" --priority critical
> !pnpm -s -C ~/hamilton hamilton status
```

**4. Run agents unattended** (the "three agents overnight" setup). Each command runs one agent with no one at the keyboard, with only HAMILTON's tools pre-approved:

```bash
kiro-cli chat --v3 --no-interactive --trust-tools=@hamilton \
  "Check in with HAMILTON as Agent A and work on what it gives you."
```

Run one per agent name (Agent A, B, C). Add urgent work with `hamilton add` from anywhere: you, a CI step, or the sample app's test-failure hook. The agent gets "Save your work and switch to Task N" in HAMILTON's answer the next time it saves a step. That route works in every Kiro surface we tested, because it needs no hook. An agent that edits files or runs commands needs Kiro's own tools trusted too: `--trust-tools=@hamilton,@builtin` trusts all of them, including shell commands, so use it only in a folder you can afford to lose. Trusting tools by server name (`@hamilton`) needs Kiro CLI 3.3.0 or newer.

**Hooks in the Kiro CLI.** The Kiro CLI reads the same `.kiro/hooks/*.json` files. Its docs say a command hook's output reaches the agent at session start and when you send a message, not after a tool call. So a `SessionStart` hook that runs `pnpm -s hamilton status` would show the agent the board. Don't rely on an after-tool hook for "switch now". HAMILTON's own answer already carries it.

**Five-minute test** (the one we ran):

1. Install and sign in: `brew install kiro-cli` (or `curl -fsSL https://cli.kiro.dev/install | bash`), then run `kiro-cli` once.
2. **Terminal 1, in the HAMILTON folder** (the `hamilton` command exists only there): `cd path/to/hamilton && pnpm hamilton serve`. Leave it running.
3. **Terminal 2, in a new empty folder:** run the `mcp add` command from step 1 above, then `kiro-cli chat`. Type `/mcp` and check that `hamilton` is listed.
4. **Terminal 3, in the HAMILTON folder again:** `pnpm -s hamilton add "Write notes.txt saying hello" --id 1`.
5. In the chat (terminal 2): *"Call the HAMILTON tool next_task with agent Agent A, do the task, then call save_progress with step id done."* Approve the tool calls.
6. In terminal 3: `pnpm -s hamilton status`. Pass if it shows `Done: 1.`

### Use it with your own agents

- **Kiro Crew:** install the Crew App, which bundles everything: `kirocrew app install https://github.com/tmoody1973/hamilton-crew-app` ([repo](https://github.com/tmoody1973/hamilton-crew-app)).
- **Kiro IDE or CLI:** install the Power in [`packages/hamilton-power`](packages/hamilton-power). It provides the MCP entry, the check-in skill and a steering rule.
- **Any MCP agent:** add `http://localhost:4141/mcp` as a remote MCP server and give the agent the check-in instructions in [`SKILL.md`](apps/crew-app/skills/hamilton-checkin/SKILL.md).

## What's in the repo

| Piece | Where | What it is |
| --- | --- | --- |
| Engine | `packages/hamilton` | Plain TypeScript, no AI. Priority, load shedding, save points, alarms. Time is passed in, so tests can replay any moment. |
| MCP service | `packages/hamilton-mcp` | One shared HTTP service: the five tools, a live event stream, `/urgent`, a git save-point route, and a write token for hosting. |
| SimSup | `packages/simsup` | The failure injector: 8 attacks (flood, urgent, crash, bad data, bad save, rate limit, killing HAMILTON, all at once) and 9 scenarios, run with HAMILTON on and off. |
| Dashboard | `packages/dashboard` | The job board: agents, tasks, alarms, the plain-English log and the alarm reference page. |
| Mission Desk and Referee | `apps/apollo` | App 1. The game, and the Referee (below). |
| Kiro agents demo | `apps/kiro-agents` | App 2. A sample app with its own `.kiro` folder (check-in steering, MCP entry, hooks), a backlog, and a scripted replay. |
| Crew App | `apps/crew-app` | HAMILTON packaged for Kiro Crew, published as [hamilton-crew-app](https://github.com/tmoody1973/hamilton-crew-app). |
| Power | `packages/hamilton-power` | HAMILTON packaged as a Kiro Power. |
| Apollo source | `reference/apollo-11` | NASA's 1969 source, unedited, as a git submodule. |
| Spikes | `spikes/` | Throwaway tests (the interrupt line, the emulator). Nothing there ships. |
| Kiro config | `.kiro/` | Specs, steering, hooks and custom agents used to build all of this. |

## The Mission Desk

You sit at the desk in 1969. Alarm records arrive while the fuel runs down. You decide GO or ABORT with a rulebook, and every call is checked against the rules. A citation checker verifies each record's code, its meaning, and the line it cites in the 1969 alarm list against the real source. The scenario itself is authored, and the screen says so. The end screen shows what you did by hand next to what HAMILTON does automatically.

## Where each rule comes from

The About and Referee pages have a Lineage panel: six real lines of the Apollo 11 software, quoted exactly, each next to the HAMILTON rule it became. A test (`apps/apollo/src/lineage/lineage.test.ts`) checks every quote against `reference/apollo-11/Luminary099`. The panel also says what HAMILTON does not copy: Apollo's hardware interrupts and timed tasks.

## The Referee: the real 1969 code checks our work

We ran the unmodified Apollo 11 lunar module software (Luminary 099) in an emulator and overloaded it. It raised a real **1202** by itself, with the job slots visible. The trigger was a flood of key interrupts. Stolen computer time alone never overflowed it, so we don't claim the radar caused it. We recorded 12 runs. The Referee page plays them beside HAMILTON's real engine given the same load as agent tasks, with a scoreboard computed from both:

- All 12 runs match on every decision except one deliberate difference. Apollo's restart cleared some jobs; HAMILTON pauses and saves them instead.
- The page plays recordings. The emulator (yaAGC/webAGC, GPL) is not in this repo; `spikes/emulator-test/setup.sh` fetches it so anyone can reproduce the recordings.
- Full method, mistakes and open questions: [spikes/emulator-test/REPORT.md](spikes/emulator-test/REPORT.md).

## Results, and what they are based on

| Claim | Evidence | Kind of agents |
| --- | --- | --- |
| The urgent fix finishes in 200 s with HAMILTON vs 640 s without; 0 vs 2 steps redone after the crash | `packages/simsup/report.md` (`app2_demo`) | Scripted (no AI) |
| A real Kiro agent in Kiro Crew checked in, took a task and saved it done by itself | `docs/build-log.md` | Real Kiro Crew agent |
| A real Kiro Crew agent, told to switch only through HAMILTON's tool answer, paused its task, did the urgent fix and resumed without redoing a saved step | `spikes/interrupt-test/README.md` | Real Kiro Crew agent |
| The 1969 software and HAMILTON make the same calls on the recorded overloads, except one difference on purpose | `apps/apollo/referee/comparison.json`, rebuilt and checked by tests | Real 1969 code in an emulator |

| In the Kiro IDE, a stop hook delivers "save your work and switch" and the agent reacts by itself; the after-tool hook runs but its output does not reach the agent | `spikes/interrupt-test/README.md` | Real Kiro IDE agent |

| A real Kiro CLI agent (3.8.1), connected with `kiro-cli mcp add`, took a task from HAMILTON and saved it done | `docs/build-log.md` (Dec 3) | Real Kiro CLI agent |

Not yet checked: a non-Kiro MCP agent, and a Kiro CLI agent being switched to urgent work. Until those are tested, we don't claim them.

## Limits

What HAMILTON does not do, so nobody has to find out the hard way:

- **Agents have to check in.** HAMILTON can't stop an agent that never calls it. An agent that goes silent for 2 minutes is treated as crashed: its task is held with its progress saved and can go to another agent.
- **It switches work only at check-ins, never in the middle of a step.** This copies Apollo. A 1969 job gave way only when its own code checked for higher-priority work (`CCS NEWJOB`, `Luminary099/INTERPRETER.agc` lines 81–82: "SEE IF A JOB OF HIGHER PRIORITY IS PRESENT, AND IF SO, CHANGE JOBS"). Apollo also had hardware interrupts and timed tasks. HAMILTON has neither, so a long step finishes before the urgent task starts.
- **Outside effects are safe only if the outside service honors the key.** `start_step` hands out the same idempotency key on a retry. If the agent crashes after a refund but before saving, the retry stops a double refund only when the payment service checks that key (Stripe and Restate do).
- **It is a scheduler, not durable execution.** HAMILTON saves what the agent tells it to save. It does not replay code the way Temporal or Restate do.
- **One machine, one SQLite file.** The board survives restarts but not losing the disk. There is no cluster or failover.
- **Tested with Kiro only.** Kiro IDE and Kiro Crew agents. Other MCP agents should work but are untested.
- **The hosted service is one demo board** behind one write token. Everyone else runs their own.

How it compares, from the vendors' own docs (checked Dec 3, 2026):

- Inngest: priority "does not interrupt a step that is already executing" ([docs](https://www.inngest.com/docs/guides/priority)).
- Restate: "rate limits and priorities planned next" ([docs](https://docs.restate.dev/foundations/key-concepts)).
- Kiro Crew 0.14.1: mostly arrival order, with a fast lane for a waiting person and a manual `steer` interrupt, and no task importance levels ([docs/crew-check.md](docs/crew-check.md)).
- No MCP tool we found combines urgent-first switching, saved progress and no agent rewrite. The closest, rhizome-mcp, has crash-safe claims and checkpoints but no switching we could see. That doesn't mean none exists. Our search notes are in [docs/product-research.md](docs/product-research.md).

## How it was built

Every behavior started as a spec in `.kiro/specs/`. Each engine promise has a property-based test (fast-check). Steering keeps the promise wording, the honesty rules and the Apollo citations straight. Hooks rerun tests, SimSup and the Referee on save, and block edits to the Apollo source. Two custom agents check the work: `apollo-checker` verifies Apollo claims against the source, and `promise-reviewer` reviews changes against the promise. Kiro's built-in code reviewer checked the CLI and the test-failure hook before they were pushed. Over three rounds and a fresh review it found 22 issues, none blocking, and we fixed all of them; details are in [docs/kiro-writeup.md](docs/kiro-writeup.md). Every step, including every mistake caught along the way, is in [docs/build-log.md](docs/build-log.md).

## Pre-existing code and assets

Everything in this repo was written from December 2, 2026, inside the Kiroween submission period. The exceptions:

- **Apollo 11 flight software** (`reference/apollo-11`): the 1969 Luminary 099 and Comanche 055 source, public domain, included unedited as a git submodule of [chrislgarry/apollo-11](https://github.com/chrislgarry/apollo-11). HAMILTON reads it and cites it but does not run it.
- **The emulator** used for the Referee recordings: yaAGC (Virtual AGC project) through webAGC, GPL-2.0-or-later. It is *not* in this repo. `spikes/emulator-test/setup.sh` downloads it into an ignored folder. Only the recordings it produced are committed (`apps/apollo/referee/emulator-runs.json`).
- **Open-source packages** installed through npm and listed in each `package.json`: the official MCP TypeScript SDK, React, Vite, Vitest, fast-check and esbuild, among others. The Crew App's `backend/hamilton-server.mjs` bundles the SDK and its dependencies (MIT).
- **The planning pack**: `HANDOFF.md`, `docs/brief.md`, `docs/kiro-prompts.md`, `docs/video-plan.md` and the mockups in `docs/mockups/`. These were written before coding started and are in the first commit (December 2, 2026). They are plans and pictures, not code.

## Credits

Apollo 11 source via [chrislgarry/apollo-11](https://github.com/chrislgarry/apollo-11) (public domain). The emulator is yaAGC by the Virtual AGC project, run through webAGC (GPL-2.0-or-later, not redistributed here). Not affiliated with NASA. Prior art in agent coordination: Rhizome MCP, Concurrent Agent MCP, agent-tasks. Kiro Crew already handles queueing and restart recovery; HAMILTON adds priority.

License: MIT.
