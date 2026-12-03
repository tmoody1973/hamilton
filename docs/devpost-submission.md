# Devpost submission: HAMILTON

Copy each section into the matching field on Devpost.

## Project name
HAMILTON

## Tagline (under 200 characters)
When your AI agents are all busy and something urgent arrives, HAMILTON puts it first, saves what was in progress, and loses nothing, the way Apollo 11's computer did in 1969.

## Category and bonus prizes
- **Category:** Resurrection
- **Bonus:** Best Kiro Crew App, https://github.com/tmoody1973/hamilton-crew-app

## Links
- **Try it (no install):** https://hamilton-green-five.vercel.app
- **Code:** https://github.com/tmoody1973/hamilton (MIT)
- **Kiro Crew app:** https://github.com/tmoody1973/hamilton-crew-app
- **How we used Kiro:** https://github.com/tmoody1973/hamilton/blob/main/docs/kiro-writeup.md
- **Video:** (YouTube link)

## Testing instructions (for judges)

Paste this into Devpost's testing instructions field. Replace `<TOKEN>` with the token from `cat ~/.config/hamilton/write-token`. Check that the field is visible to judges only, and rotate the token in Coolify after judging.

> **No login needed to look around:** https://hamilton-green-five.vercel.app (a front door with three ways in; the Mission Desk game at `/#/desk`, the Referee at `/#/referee`, the "Use it" page at `/#/use`). The live job board for our hosted HAMILTON: https://hamilton-green-five.vercel.app/board/?api=https://hamilton.moodyco.dev
>
> **To connect your own Kiro agent to our hosted HAMILTON:**
> 1. In a Kiro workspace, create `.kiro/settings/mcp.json`:
>    ```json
>    { "mcpServers": { "hamilton": { "url": "https://hamilton.moodyco.dev/mcp",
>        "headers": { "Authorization": "Bearer <TOKEN>" } } } }
>    ```
> 2. Add a task (any terminal):
>    `curl -X POST https://hamilton.moodyco.dev/tasks -H "Authorization: Bearer <TOKEN>" -H "content-type: application/json" -d '{"id":"j1","title":"Write a hello note","priority":"normal"}'`
> 3. Ask the agent: *"Call where_was_i with agent name Judge, then next_task, do the task, and save_progress with step id done."* Watch the task move on the live board.
> 4. To see a switch: while it works, add a second task with `"priority":"critical"`. The agent is told "Save your work and switch" at its next save.
>
> **Write token:** `<TOKEN>` (judges only). The board clears itself after an hour of no activity. If you prefer, run your own HAMILTON in two minutes: `git clone --recurse-submodules https://github.com/tmoody1973/hamilton && cd hamilton && pnpm install && pnpm hamilton serve`.

## Inspiration

It's 2 a.m. A developer has left three Kiro agents working on an app. A security fix comes in, and every agent is busy with something routine. Without a scheduler, the fix waits its turn behind thirty other tasks. If an agent crashes halfway through, its replacement starts over and repeats work that was already done.

Margaret Hamilton's team solved this problem in 1969. Minutes before Apollo 11 landed, its computer was asked to do more than it had time for and flashed alarm 1202. Her software didn't freeze. It dropped the less important jobs, restarted in a split second from a safe place, and kept steering, and the lander touched down. She also coined the term "software engineering". She died on September 30, 2026. HAMILTON is named for her.

## What it does

HAMILTON is a scheduler that AI agents check in with. It's a scheduling layer for agent teams, not a framework you rewrite your code into. Agents call five MCP tools: `next_task`, `save_progress`, `where_was_i`, `report_overload` and `start_step`. It makes four moves:

- **Urgent work goes first.** When every agent is busy and more important work arrives, the least important task is paused with its progress saved, and its agent is told "Save your work and switch to Task N." The board raises alarm **1202**, as Apollo did.
- **Crashes lose nothing.** A new session asks "where was I?" and skips every saved step. A step marked done never runs twice.
- **Bad save points are caught.** A checkpoint that can't be trusted is dropped, and the task restarts from the last good one (alarm **1107**).
- **Rate limits are respected.** An agent told "too many requests" gets no new work for 30 seconds (alarm **1105**).

Every alarm is one plain-English sentence with a level and a "what to do" line, modeled on the 1969 alarm list.

In our recorded demo run, the security fix arrives with 30 routine tasks ahead of it. With HAMILTON it starts at once and is done in 200 seconds. Without HAMILTON it waits behind all 30 and takes 640 seconds, and the crashed agent repeats 2 finished steps. *(Scripted agents, so the run is identical every time.)*

**With real agents:**
- **In Kiro Crew,** an agent whose instructions never mentioned the urgent task saved a step, read "Save your work and switch" in HAMILTON's answer, switched to the fix, and then resumed its old task without redoing the saved step.
- **In the Kiro IDE,** the same message reaches a busy agent through a stop hook.

**The resurrection, and the proof it's real.** We didn't stop at being "inspired by" Apollo. We ran the unmodified Apollo 11 lunar module program (Luminary 099) in the yaAGC emulator and overloaded it until it raised its own 1202. We read its job slots from memory, recorded 12 runs, and scored HAMILTON's real engine against them. The **Referee** page plays those recordings beside HAMILTON: every decision matches except one difference on purpose, because Apollo threw cleared work away and HAMILTON saves it.

Along the way we found that our 1202 came from a flood of key presses, not radar, so we say so. We also found that the program searches 8 job slots, even though its own comment and constant say 7.

**The Mission Desk** lets anyone, even a 14-year-old, feel the 1969 job:
- Four cards explain how the computer juggled jobs, then a coach walks you through a practice alarm.
- The DSKY's PROG light comes on, and you key VERB 0 5, NOUN 0 9, ENTR, as the crew did, to read the code.
- You hear the real NASA audio: "It's a 1202." "We're Go on that alarm."

## How we built it

Entirely in Kiro, over two days (December 2–3, 2026; every step is in `docs/build-log.md`). It's a pnpm monorepo in TypeScript:
- a pure engine with a SQLite board that survives restarts;
- an MCP service on the official SDK;
- SimSup, a failure injector with 8 attacks and 9 scenarios;
- a job board;
- the Mission Desk and Referee;
- a Kiro Crew app and a Kiro Power.

- **Specs:** 15 specs in EARS form. When a requirement changed (Apollo raised 1202 for *any* job with no free slot, not only when something was paused), the spec changed first, and the engine, tests and Referee followed.
- **Property-based tests:** 24 (fast-check), including the brief's eight promises. We broke the engine on purpose to prove each property catches its bug.
- **Steering:** the promise is word-for-word ("never reword"), "never fake a result", and the Apollo map loads only for engine files.
- **Hooks:** 9 (5 in the repo, 4 in the sample app). They rerun engine tests, SimSup and the Referee comparison on save, check every Apollo citation, and block edits to the 1969 source. In the sample app, hooks carry the interrupt line, and one more runs the tests on save and files a critical task with `hamilton add` when they fail.
- **Custom agents:**
  - `apollo-checker` confirmed our Apollo claims line by line.
  - `promise-reviewer` ran in Kiro Crew and returned "fix first". It found a stale test report, a missing property test and a weak guard hook, and we fixed all three.
- **Kiro's code reviewer:** we ran it on the new CLI and test-failure hook before pushing. It ran in rounds and asked for more repository files when it needed them. Round 1 found 5 issues (2 medium, 3 low, none blocking). The worst was that a test file that fails to load would file a new critical task on every save. Round 2 confirmed the fixes and found 3 more, including that a password inside `HAMILTON_URL` could be printed in an error. While writing the test for that, we found Node's own error text leaked it too, and fixed both. Round 3 found 7 more (1 medium: a partly fixed test run filed a second critical task). A fresh review found 7 more low ones, among them that the code under test could read the write token. 22 findings in all, none blocking, all fixed. Each round's findings and fixes are in `docs/build-log.md`. Two kinds of review: Kiro's general reviewer for code, and our own `promise-reviewer` for HAMILTON's promise.
- **Lineage panel:** the About and Referee pages show six real Luminary 099 lines, quoted exactly, next to the HAMILTON rule each became (switch only at a check-in, never mid-step, pause for more important work, 1202, save points, 1107). A test checks each quote against the 1969 file. It also says what HAMILTON doesn't copy: Apollo's interrupts and timed tasks (`WAITLIST.agc` 39-40).
- **MCP:** HAMILTON *is* an MCP server, so any MCP agent can use it with one config entry.
- **Kiro Crew:** an installable app with HAMILTON's backend, the tools, a check-in skill, three agents, a dashboard page with live warning lights, and a Cmd+K command. It installs straight from GitHub.
  - **Why Crew needs it:** we read the source of Crew 0.14.1. Waiting work runs mostly in arrival order. A person waiting goes first, and an agent can interrupt others by hand with `steer`. But tasks have no importance levels, nothing ranks the most important task first, and an interrupted agent gets no saved progress back. HAMILTON adds exactly that part. Details and file names: `docs/crew-check.md`.

## Challenges we ran into

- **Making the old code tell the truth.** Our first alarm detector counted the DSKY's RSET key as a 1202. We printed before-and-after values and found five false alarms out of six. We also had job names wrong twice before any claim went out.
- **The interrupt line.** Kiro's docs said an after-tool hook's output reaches the agent. In the IDE it runs but doesn't reach it, and Crew doesn't load workspace hooks at all. We tested three routes and kept the two that work: a stop hook in the IDE, and the instruction inside HAMILTON's own answer in Crew.
- **Honesty under deadline.** The mockup promised "4 of 4 match". The data said otherwise until we fixed the engine, so the page showed "Differs" until it was really true.

## Accomplishments that we're proud of

- Running the real 1969 software and letting it grade our work.
- A real Kiro Crew agent switching to urgent work by itself, with nothing in its prompt about it.
- A game a first-time player can learn in two minutes, with no accessibility violations found by axe.

## What we learned

The 1969 team's best idea wasn't speed. It was deciding ahead of time what matters most and saving progress so you can recover. That is just as true of AI agent teams. We also learned that reading the real source beats trusting the comments.

## Limits (what it does not do)

- **Agents have to check in.** HAMILTON can't stop an agent that never calls it. A silent agent's task is held with its progress saved after 2 minutes.
- **It switches only at check-ins, never mid-step.** That is how Apollo worked too: a job gave way only when its own code checked for higher-priority work (`CCS NEWJOB`, `INTERPRETER.agc` lines 81–82). Apollo also had hardware interrupts. HAMILTON doesn't.
- **Outside effects are safe only if the outside service honors the key** that `start_step` hands out.
- **A scheduler, not durable execution.** It saves what the agent tells it to; it doesn't replay code like Temporal or Restate.
- **One machine, one SQLite file. Tested with Kiro agents only.**

Why it's still new: Inngest's docs say its priority "does not interrupt a step that is already executing." Restate lists "rate limits and priorities planned next." Kiro Crew runs waiting work mostly in arrival order. No MCP tool we found combines urgent-first switching, saved progress and no agent rewrite. That doesn't prove none exists.

## What's next for HAMILTON

- **A shared public HAMILTON with an account and a board per user.** Today the hosted service at `https://hamilton.moodyco.dev` is one board protected by one write token, meant for our demos and the judges; everyone else runs their own (two minutes, or the Crew app). A real shared service needs sign-up, a separate board and token for each user, and limits against abuse.

- Finish testing the Kiro CLI. A real Kiro CLI 3.8.1 agent already connected with `kiro-cli mcp add`, took a task and saved it done. Still to try: unattended agents with `--no-interactive`, and a Kiro CLI agent being switched to urgent work.
- Test other MCP agents (Claude Code, Cursor).
- Publish the Crew app to the Crew App Store.
- Raise an alarm's level when the same alarm keeps repeating, the one stretch goal we listed but didn't build.

## Built with
TypeScript, Node.js (`node:sqlite`), Model Context Protocol (official TypeScript SDK), React, Vite, Vitest, fast-check, esbuild, Docker, Vercel, Kiro IDE, Kiro Crew, yaAGC/webAGC and yaYUL (Virtual AGC project, used only to make the recordings), the Apollo 11 source (public domain).

## Pre-existing material (disclosed)
- The Apollo 11 source is included unedited as a git submodule.
- The emulator is downloaded by a setup script and not redistributed (GPL).
- npm packages are listed in `package.json`.
- The planning pack (brief, prompts, mockups) is in the first commit.
- Images and audio are public domain (NASA, Draper Laboratory, the White House), credited where they appear.
