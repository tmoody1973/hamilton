# How Kiro built HAMILTON

HAMILTON is a priority scheduler for AI agent teams, modeled on the software that landed Apollo 11. It was built in Kiro from an empty folder. That covers an engine, an MCP service, a failure injector, a dashboard, a game, an emulator investigation of the real 1969 code, a Kiro Crew app and a Kiro Power. The full step-by-step record, mistakes included, is [`docs/build-log.md`](build-log.md). Every claim below points at a file in the repo.

**Who it's for:** a developer running three Kiro agents overnight. When a security fix arrives and every agent is busy, HAMILTON pauses the least important task with its progress saved and starts the fix at once. It's a scheduling layer for agent teams, checked against the real Apollo 11 software. Apollo is the proof, not the pitch.

One rule ran through the whole build, set in steering: **never fake a result.** Many of the decisions below came from that rule.

## Kiro surfaces: IDE, Crew and CLI

- **Kiro IDE** is where everything was designed and written. That covers the specs, the code, the tests, and reading the 1969 source. Most work happened in long sessions. Kiro read the mockups, wrote specs, built, ran the tests, took headless-browser screenshots of its own pages, and fixed what it saw.
- **Kiro Crew** (0.14.1, installed with the official signed installer) is where HAMILTON was *used*. Crew ran real agents against HAMILTON's MCP service: a Crew agent checked in, took a task, and saved it as done by itself in 15 seconds. Crew also ran our custom agents (below) headless from the command line with a credit cap (`kirocrew chat --headless --budget`). That made agent checks cheap and repeatable.
- **How they differed:** the IDE suited building, where every edit lands in front of you. Crew suited running, with agents, apps and a dashboard that keep going without you. Two things Crew did that the IDE doesn't: it refused to run HAMILTON's backend until the app was trusted by name, and it kept the app's data through an uninstall and reinstall.
- **Kiro CLI** (3.8.1) was tested last, as a user would meet it. We wrote the setup from the Kiro docs first. Then `kiro-cli mcp add --name hamilton --url http://localhost:4141/mcp --scope workspace` connected a fresh folder, and a Kiro CLI agent took a task from HAMILTON, wrote the file and saved it done. The board logged "Agent A started" and "Agent A finished". It needed no code change. Our first try failed only because the instructions didn't say which folder `pnpm hamilton serve` runs in, so we fixed the instructions. Unattended runs and the switch message in the CLI are not tested yet.
- **Not used:** Kiro Web.

## Spec-driven development

`.kiro/specs/` has 13 specs: job-queue, load-shedding, save-and-resume, alarms, mcp-server, simsup, dashboard, kiro-agents-app, mission-desk, hosted-demo, emulator-test, referee and crew-app. Each has requirements in EARS form ("WHEN … THE SYSTEM SHALL …"), a design, and a task list. Even the emulator experiment was a spec, with a pass/fail rule written before the test ran.

**How we structured them:** one spec per behavior, small enough to finish in one session. Each requirement in the engine specs maps to at least one test. Where a spec had to interpret the brief, it said so in an "Interpretation to confirm" section rather than deciding quietly. For example, crash and resume go to the activity log rather than raising alarms.

**One requirement that changed the design:** the alarms spec first said 1202 fires only when HAMILTON pauses something for more important work. Comparing against the real 1969 code showed the Executive raised 1202 for *any* job request with no free slot (`EXECUTIVE.agc:207-208`). The spec gained rule 2a: work that must wait raises 1202 once per overload. The engine, its tests and a new property test followed from the spec, in that order. Updating the spec first also surfaced three knock-on effects before they shipped:
- the demo replay's test,
- the SimSup report,
- a SimSup test that had used "flood expects 1202" as its example of a *failing* expectation.

**Specs vs. chat-only work:** the hackathon guide suggests building one piece both ways on purpose. We did not run that controlled comparison, so we won't claim a measured difference. What we saw: chat-only work was where our mistakes clustered, in the throwaway emulator spike. A label parser that dropped names containing digits, and a restart detector watching the wrong register, both came from moving fast without written requirements. The spec-driven pieces had their requirements checked by tests before they were called done.

## Steering

Five files in `.kiro/steering/`:

| File | Loads | What it does |
| --- | --- | --- |
| `product.md` | always | The promise, word for word, with "never reword"; positioning (an add-on to Crew, not a rival); "never fake a result"; explain things plainly. |
| `tech.md` | always | Engine rules: time is passed in, never read from the clock; a property test for every engine requirement; a SQLite board that survives restart; GPL emulators stay in `spikes/`; a build-log line after every step. |
| `structure.md` | always | Where every piece lives. |
| `apollo-map.md` | only for `packages/hamilton/**` | Each HAMILTON behavior mapped to the Apollo file, routine and line it comes from, every line opened and checked. |
| `plain-english.md` | only for alarm files | How an alarm sentence is written: what HAMILTON did, then whether it is safe to keep going. |

**The strategy that made the biggest difference** was steering that states what *must not* happen, not only how to write code. "Never fake a result" and "the 1969 software must raise the alarm by itself" shaped the most important page in the project. The Referee's mockup showed "4 of 4 decisions match". The real data didn't support that at first, so the page showed "Differs" and explained why. The fix went into the engine (rule 2a above), not into the page. The promise's "never reword" rule also kept the wording identical across the README, the game, the Crew page and the Power. A test checks the Crew page's copy.

The two file-matched steering files kept long Apollo tables out of every prompt and loaded them only where they mattered.

## Agent hooks

Five hooks in `.kiro/hooks/`, plus two in the sample app:

| Hook | Trigger | What it automates |
| --- | --- | --- |
| Test engine on save | file save in `packages/hamilton` | Runs the engine tests, including the property tests. |
| SimSup on scenario save | file save in `packages/simsup/scenarios` | Reruns the failure scenarios and rewrites the report. |
| Referee on engine save | file save in `packages/hamilton/src` | Reruns the Referee comparison. Its saved data is generated by the engine, and a test fails if it is out of date. |
| Check shift citations | file save of the game's alarm records | Verifies every code, name and line number against the 1969 source. |
| Protect Apollo source | before any file write | Blocks edits to `reference/apollo-11`. |
| Sample app: check-in | session start | Tells the agent to ask HAMILTON "where was I?" first. |
| Sample app: interrupt line | after each tool use, and at stop | Asks HAMILTON whether urgent work is waiting, and if so tells the agent to save and switch. |

**How they improved the process:** the Referee hook closes a loop that would otherwise rely on memory. Change the engine and the comparison with the 1969 code is rerun. That is how the rule-2a change showed up on the scoreboard straight away.

**A hook that caught a problem in itself:** the Apollo guard blocked a README rewrite just because the README mentioned `reference/apollo-11`. Its pattern searched everything being written, not only where it was going. We narrowed it to the target path. The `promise-reviewer` agent then pointed out that the narrowed version knew only three names for a path field, so we widened it. `apps/apollo/src/shift/guard-hook.test.ts` now runs the hook's own command against 13 cases: writes into the source blocked under every field name, and files that only mention the folder allowed.

**The interrupt line, tested in both the IDE and Crew** (`spikes/interrupt-test/README.md`). HAMILTON has to tell a busy agent "save your work and switch" in the middle of its work. We tested three routes:
- **After-tool hook, in the Kiro IDE: Partial.** It ran after every file write, but its output never reached the agent. The session record has no trace of the message. This matches Kiro's hook tool, not the public docs, which say the output reaches the agent.
- **Stop hook, in the Kiro IDE: Pass.** When the agent tried to finish, the hook printed `{"decision":"block","reason":"HAMILTON says: save your work and switch to Task 13."}`. The agent took another turn by itself, said its work was saved, and went looking for Task 13. Getting there took a fix: our first version exited 1, as an old note suggested. Kiro's docs and Crew's source both say exit 0 with that JSON. The sample app's real hook now uses this format, with tests.
- **The instruction inside HAMILTON's tool answer, in Kiro Crew: Pass.** A real Crew agent, never told about urgent work, read "Save your work and switch to Task t1-urgent" in a `save_progress` answer. It switched, did the fix, and resumed its paused task without redoing the saved step. Crew doesn't load a workspace's hooks, so in Crew this route needs no hook at all.

## MCP

HAMILTON *is* an MCP server: one shared service at `/mcp` with five tools (`next_task`, `save_progress`, `where_was_i`, `report_overload`, and `start_step`, added after an outside review pointed out the side-effect window). It is built on the official MCP TypeScript SDK and tested with a real MCP client.

**What MCP made possible:** HAMILTON needs nothing from an agent except that it can call tools. The same service serves:
- the sample app's agents,
- Kiro Crew agents (through the Crew App),
- the Power for Kiro IDE and CLI users,
- any other MCP agent.

Nobody rewrites their agents around HAMILTON; they add one MCP entry. Without MCP this would have to be a library each agent framework imports, and that is exactly what the product says it is not. A real Crew agent found the tools, loaded them and used them in the right order, guided only by a skill file.

**MCP used to build it:** Kiro's documentation lookups (`kiro.dev/llms.txt`, the manifest reference) settled file formats before any file was written. We did not reach the step of having the agents building HAMILTON check in with HAMILTON.

## Property-based testing

There are 20 property tests (fast-check). Eleven cover the engine and turn the brief's eight promises into code. Eight cover the game and one covers its keypad. For any random mix of arrivals, priorities, capacity and crash points:

- **P1, P6:** critical work finishes, and nothing waits forever.
- **P2, P5:** no task is lost, and a task has one owner at a time.
- **P3:** a task's completed steps only grow; resume never goes backward.
- **P4:** a started task is never less important than another open task.
- **P7:** a saved step is never run again, even after crashes.
- **P8:** reopening the database gives an identical board.
- **Save points and holds:** a damaged save point is never resumed from; after 1105 an agent gets nothing until its hold ends; off mode is strict arrival order with no alarms.
- **Rule 2a:** any flood behind a full set of critical tasks raises exactly one 1202 and loses nothing. Any k separate overloads, each drained to an idle board, raise exactly k (added after the reviewer agent below asked for it).

On the game side: a filed verdict never changes, the same inputs always give the same score, fuel never rises, and only the exact restart sequence is accepted.

**Did they catch what unit tests missed?** They proved they can, by mutation. We broke the engine on purpose and checked the properties noticed:
- breaking save-point retention failed P3;
- ignoring the slot limit failed P2 and P5;
- removing the once-per-overload rule failed the new property along with a unit test;
- disabling the reset at the end of an overload failed the k-overloads property.

We don't have a recorded case of a property test being the first thing to find a real bug, so we don't claim one. The bugs we recorded were caught by running the system and reading its output, all in the build log. Example: a demo script whose alarm named the wrong task.

## Custom agents

- **`apollo-checker`** (`.kiro/agents/apollo-checker.md`): read-only. It checks any claim about the 1969 software against the source and answers confirmed, wrong or not found, with `file:line` quotes. Shell access is limited to search commands by a permission rule. We ran it in Kiro Crew on four of our claims. It confirmed all four, and added a detail we hadn't recorded: the program's constant `NO.CORES` says 7 job slots (`EXECUTIVE.agc:162`) while the code searches 8. The project already relied on 8, and now it has the exact lines that explain the disagreement.
- **`promise-reviewer`** (`.kiro/agents/promise-reviewer.md`): reviews a diff against the promise and the honesty and engine rules, then gives a verdict of ship, fix first or blocked. Its steering files are loaded as resources. We ran it in Kiro Crew on the last three commits (61 seconds, 3.8 credits). Its verdict was **fix first**, and its findings were real:
  1. *A number in the SimSup report changed with no explanation* (36 tasks done became 34). We traced it: an earlier commit removed two tasks from the scenario but didn't regenerate the saved report, so the old report was stale. Running the report at the commit before the engine change gave the same 34 tasks and the same times, which proved the engine change didn't alter scheduling. No task was lost.
  2. *The overload reset had a unit test but no property test*, against our own steering rule. We added one and proved it by breaking the reset.
  3. *The narrowed guard hook only knew three names for a path field.* We widened it and added 13 tests that run the hook's actual command.
  4. *It hadn't seen a test run.* We ran the full suite.

  It also confirmed, with file and line, that the promise wording was unchanged everywhere and that the engine never reads the clock.
- **Kiro's code reviewer** (built in, not one of ours): we used it on the CLI and the test-failure hook (review `rev-700a46e3`). It works in rounds: we submit the commits, it asks for the repository files it needs, and it returns findings with a severity. We answer each finding (fixed, won't fix, and so on) and resubmit.
  - *Round 1:* 5 findings, 2 medium and 3 low, none blocking. The two medium ones were real bugs in the hook. A test file that failed to load gave the task a new id on every save, so every save filed another critical task. And if `pnpm` was missing, the hook printed "nullnull" and filed nothing. The three low ones were about the write token: it could go over plain http to another machine, `status` sent it to a page that needs none, and requests had no timeout.
  - *Round 2:* it confirmed 4 fixes and found 3 more low ones. A test runner that couldn't start was treated as failing tests. A fixed test that broke again was never filed again. A password inside `HAMILTON_URL` could be printed. Writing the test for the last one showed Node's own fetch error also repeats the full URL, password included. The reviewer hadn't flagged that, and we fixed it too.
  - *Round 3:* it confirmed 2 more fixes and found 7, 1 medium and 6 low. The medium one was a real bug: the task id came from the exact set of failing tests, so an agent that fixed one of three tests and saved got a second critical task. Now there is one open "fix the tests" task at a time. The low ones: test names went into the title unchecked (anyone who edits a test controls its name, and agents read titles); two slow-reply and fallback gaps; a bare `pnpm hamilton` stopped starting the service; a crash on an odd reply; and this very line, which pointed to a round 3 the build log didn't have yet. We fixed all 7 and checked them with a fresh review.
  - *Fresh review (`rev-bb9bde97`):* no repeats of earlier findings, 7 new low ones. The test run inherited the write token, so any code under test could read it; it now runs without HAMILTON's settings. Others: suite lines counted as failing tests; no last-resort guard for the "never block a save" promise; an unreadable board was reported as "already filed"; an untrimmed token; terminal escape codes in titles printed by `status`; and an odd board reply. All fixed. We stopped there: each round found smaller things, and the video still needed building.

  It complements `promise-reviewer`: Kiro's reviewer is better at general bugs and security in code, and ours knows HAMILTON's promise and honesty rules.
- **`hamilton-agent-a`, `-b`, `-c`** (in the Crew App): the agents that work under HAMILTON. They use its tools and follow the check-in skill.

## Kiro Crew app and Kiro Power

- **Crew App** ([tmoody1973/hamilton-crew-app](https://github.com/tmoody1973/hamilton-crew-app)): bundles everything a Crew team needs.
  - HAMILTON's service as the app backend, its board kept in the app's data folder;
  - the five MCP tools;
  - the check-in skill and the three agents;
  - a dashboard page with live warning lights;
  - a Cmd+K command.

  Before writing it, we generated Crew's own scaffold and read the gateway's code. That showed backends must use ports 9100–9200 and that Crew forwards `/apps/<name>/api/<path>` as `/api/<path>`, which the service now answers read-only. We tested the whole path: installed from the public GitHub URL, enabled, updated in place, and confirmed the board survived.
- **Power** (`packages/hamilton-power`): the same MCP entry, skill and a steering rule, for Kiro IDE and CLI users who aren't on Crew. Honest status: built to the documented format, not yet installed in Kiro.
- **Third-party Powers:** we didn't use any.

## Limits

The full list is in the README's "Limits" section. In short: agents must check in, switching happens only at check-ins (as in Apollo's `CCS NEWJOB`, without Apollo's interrupts), `start_step` keys protect outside effects only if the outside service checks them, it is not durable execution, it runs on one machine, and only Kiro agents were tested.

## What we would do next

- Build a shared public HAMILTON with sign-up, a board and token per user, and abuse limits. Today the hosted one is a single demo board behind one write token.

- Install the Power in Kiro to prove it loads.
- Run the spec vs. chat-only comparison on purpose, and record it.
- Have the agents building HAMILTON check in with HAMILTON, using it on itself.
