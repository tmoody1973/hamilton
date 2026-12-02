# HAMILTON handoff for Kiro

Kiro: read this file first, then `docs/brief.md`. Where this file and any other doc disagree, this file wins.

The person you're working with, Tarik, is not a full-time engineer. Explain everything in plain English: short sentences, define any technical term the first time, and say what you did, what you found, and what he needs to decide.

## 1. The project in one minute

- **What:** HAMILTON is an add-on for Kiro Crew that decides which work goes first when a team of AI agents is buried. It runs urgent work first, pauses low-priority work without losing it, lets a crashed agent resume from saved progress without repeating finished steps, and raises plain-English alarms.
- **The pitch in one sentence:** Crew makes extra work wait safely; HAMILTON decides what goes first, the way Apollo did. Crew already queues work and brings it back after a restart, so never pitch HAMILTON as "the thing that stops work being lost." Pitch priority.
- **Where the idea comes from:** the Apollo 11 lunar module computer did exactly this in 1969 when it raised the 1202 alarm and kept landing.
- **The opening act (added Nov 18):** the Mission Desk, a short game where the player sits at a 1969 flight controller's desk and makes the GO or ABORT call on each alarm by hand. It exists to make people feel the problem before they see HAMILTON solve it for AI agents. See section 6b.
- **What proves it:** SimSup (a tool that attacks HAMILTON on purpose) and the Referee (the real 1969 software, running in an emulator, checking that HAMILTON makes the same decisions).
- **Why:** an entry in the Kiroween 2026 hackathon, Resurrection category. Submission deadline: Dec 4, 2026, 2:00 PM Pacific. Plan to submit Dec 3.
- **The promise (never reword):** "Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost."

## 2. Ground rules

1. **Everything is built in Kiro.** The hackathon requires it and judges score how deeply Kiro was used. That includes the two tests below.
2. **Spec before code.** Every piece of the product starts as a Kiro spec. No product code from chat alone.
3. **Test code goes in `spikes/`.** It is throwaway. Nothing in `spikes/` ships.
4. **Never edit `reference/apollo-11/`.** It is NASA's 1969 code, kept exactly as written.
5. **Never add `.kiro` to `.gitignore`.** That can disqualify the entry.
6. **Never fake a result.** If the old software doesn't raise a 1202 by itself, say so. Do not write code that displays one.
7. **Licenses.** The webAGC and yaAGC emulators are GPL-licensed. Keep them inside `spikes/` for now, do not copy their code into the product, and flag the license question for Tarik.
8. **Time-box.** Each test gets one working day. If you're stuck at the end of it, stop and report.
9. **Only state what you verified.** Mark anything you didn't check as unverified.
10. **Log as you go.** After every finished step, add a line to `docs/build-log.md`: what Kiro did, what Tarik corrected, which Kiro feature helped.

## 3. Start here: find out where things stand

Look at the repo and tell Tarik, in plain English:

- Does the repo have a license, a `.kiro/` folder and `docs/`?
- Is `reference/apollo-11/` cloned?
- Which steering files, specs and hooks exist in `.kiro/`?
- Is there any code in `packages/` or `apps/` yet, and do its tests pass?
- Which steps in `docs/kiro-prompts.md` look done?

If steering doesn't exist yet, run Prompts 1 to 6 in `docs/kiro-prompts.md` first.

### 3b. Check what Crew already does (30 minutes, before any building)

**The question in plain English:** Kiro's own team has been adding overload handling to Crew. Does today's Crew already let an urgent task jump the line? If it does, HAMILTON's main selling point is gone and the plan changes.

Read these and report back:

- Crew docs, "System & storage": https://kiro.dev/docs/crew/system/
- Pull request #10521, "queue, admit and recover work under overload": https://github.com/kirodotdev/KiroCrew/pull/10521 (is it merged, and in which version?)
- Issue #16480, the queueing redesign: https://github.com/kirodotdev/KiroCrew/issues/16480
- Issue #15615, a task re-run four times: https://github.com/kirodotdev/KiroCrew/issues/15615
- The installed Crew version's changelog.

Answer four questions, marking each "verified in docs", "verified by trying it" or "unverified":

1. When more work arrives than Crew can run, in what order does it start the waiting work? Arrival order, or something smarter?
2. Can a user or an agent mark a task urgent so it starts ahead of others?
3. Will Crew ever pause a running task to make room for a more important one?
4. After a crash or restart, does Crew skip steps that already finished, or can they run twice?

What the answers mean:

| Finding | What changes |
| --- | --- |
| Crew has no priority and never pauses running work (expected, but unverified) | Plan stands. Pitch priority and making room. |
| Crew has priority but never pauses running work | Narrow the pitch to "making room when every agent is busy" plus the Referee. |
| Crew does both | Stop and tell Tarik. The add-on story is weak; the Referee has to carry the entry, and App 2 shrinks to a short demo. |

Save what you find in `docs/crew-check.md`. The write-up will quote it.

## 4. Test 1: the interrupt line

**The question in plain English:** when a Kiro agent is busy working, can HAMILTON tap it on the shoulder? HAMILTON can only answer when an agent calls it. The plan is to use a Kiro hook (a small script Kiro runs automatically after each thing the agent does) to pass a message into the agent's conversation. We need to know whether that message actually reaches the agent.

**Why it matters:** the best moment in the demo is an agent being told "save your work and switch to the urgent task." If hooks can't deliver that message, the demo needs a different centerpiece.

Steps:

1. Create `spikes/interrupt-test/` with a tiny script that prints `HAMILTON says: save your work and switch to Task 13.` and also writes whatever Kiro sends it to a log file.
2. Create a hook in `spikes/interrupt-test/.kiro/hooks/` that runs that script after each tool use. Check the trigger name and file format against Kiro's hooks docs before writing it.
3. Tarik opens that folder in a new Kiro session and gives the agent a small multi-step task: "Create three text files, one at a time, each containing a different number."
4. Read the log file and ask Tarik what he saw.
5. Repeat in each surface he plans to film: the IDE, Kiro Crew, and the command-line tool.

**Pass:** the agent visibly reacts to the message (mentions Task 13, or stops to save).
**Partial:** the script ran but the agent ignored or never saw the message.
**Fail:** the hook didn't run.

If it fails everywhere, the fallback is that HAMILTON puts the switch instruction in the agent's next normal reply, and the crash-and-resume moment becomes the demo's centerpiece.

## 5. Test 2: a real 1202 from the real 1969 code

**The question in plain English:** can we run the actual Apollo 11 software in a pretend 1969 computer (an emulator), overload it the way the radar did in 1969, and watch it raise the 1202 alarm without our help? And can we see which jobs it was running?

**Why it matters:** if yes, the project can claim "our scheduler makes the same decisions as the software that landed on the Moon." If no, it goes back to "inspired by Apollo."

Work in `spikes/emulator-test/`. Run this as a Kiro spec named `emulator-test`, so the investigation itself is evidence of spec-driven work.

Steps:

1. **Get an emulator running.** Clone https://github.com/michaelfranzl/webAGC into the spike folder. It is a browser version of the yaAGC emulator, and its demo loads `Luminary099.bin`, the Apollo 11 lunar module program. Serve the demo locally. Checkpoint: the simulated display responds to the lamp test or shows the clock, as the demo page describes.
2. **Learn how to talk to it.** Read webAGC's README and demo code: how to press keys, read the display and warning lights, read memory, and send signals in.
3. **Find the job slots.** In `reference/apollo-11/Luminary099/`, read `EXECUTIVE.agc` and `ERASABLE_ASSIGNMENTS.agc`. Find where the seven "core sets" (job slots) live in memory, how a slot is marked free or busy, and where the alarm code is stored. Already confirmed: `EXECUTIVE.agc` lines 207-208 raise 1202 when no slot is free; lines 146-147 raise 1201. Look the rest up; do not assume addresses.
4. **Steal time.** In 1969 a radar sent a stream of signals, each making the computer pause to count it, costing about 13% of its time. Find how the emulator accepts those counter signals and send them at a similar rate.
5. **Get the software busy.** This is the hard, unverified part. The 1202 happened mid-landing, when the software was already working hard; an idle computer will probably shrug off stolen time. Investigate in this order and stop at the first that works:
   - Has anyone documented reproducing the 1202 in yaAGC or Virtual AGC? Check https://www.ibiblio.org/apollo/ and the project's GitHub issues.
   - Can the landing program be started in the emulator with simple fake inputs?
   - Is any other state of the real software busy enough to overflow when time is stolen?
6. **Record it.** If a 1202 appears, log the job slots before and after, and the restart.

**Pass:** the unmodified program raises 1202 after time is stolen, and the job slots can be read.
**Partial:** slots can be read and time stolen, but the software can't be made busy enough in a day. Report what it would take.
**Fail:** the emulator won't run the program, or its memory can't be read.

## 6. After the tests

| Test 1 | Test 2 | What we build |
| --- | --- | --- |
| Pass | Pass | App 2 with live "save and switch," the Mission Desk, plus the Referee |
| Pass | Fail | App 2 as planned; the Mission Desk carries the 1969 side; no Referee; pitch says "inspired by" |
| Fail | Pass | App 2 centers on crash-and-resume; the Mission Desk and the Referee |
| Fail | Fail | App 2 centers on crash-and-resume; the Mission Desk carries the 1969 side; SimSup and property tests carry the proof |

The Mission Desk is built in every row. It does not depend on either test.

Tell Tarik which row we're in, and which row of the Crew check (section 3b) we're in. Then build in this order, using `docs/kiro-prompts.md`:

1. Engine specs with property tests (job queue, making room, save points, alarms). Before writing the alarms spec, open `reference/apollo-11/Luminary099/ASSEMBLY_AND_OPERATION_INFORMATION.agc`, find the alarm code list, and check it against the "Alarm reference" table in `docs/brief.md`. Fix the table where it differs and tell Tarik what changed.
2. The MCP server (four tools, one shared service).
3. SimSup and the dashboard.
4. App 2: sample app, hooks, Crew App packaging, replay mode.
5. The Mission Desk (section 6b). It runs alongside the engine on its own track, because it needs no AI, no server and nothing from the engine except the list of alarm definitions.
6. The Referee, only if Test 2 passed.
7. The support-desk demo (section 7) and the 20-minute cross-agent check. One day.
8. Video and write-up. Follow `docs/video-plan.md`.

The order above shows what depends on what. The dates are in the schedule below.

**The schedule from Nov 18 (this replaces every date above).** Nothing is built yet, and Tarik has decided that nothing is cut. Everything ships, so the work runs on two tracks at once instead of one after another.

How two tracks work with one person: each track is its own Kiro session on its own git branch. Tarik approves specs during the day; Kiro Crew's Task Runner builds approved specs overnight; each morning starts with a plain-English report on what was built, what failed and what needs his decision. Merge a branch into main only when its tests pass. Keep a note of every overnight run in `docs/build-log.md`; it is strong evidence of Kiro use.

| Date | Track A: HAMILTON and the agents | Track B: the 1969 side |
| --- | --- | --- |
| Wed Nov 18 | Repo, license, steering (Prompts 1 to 6), section 3, the Crew check (3b), Test 1 | Clone `reference/apollo-11/`; run the SPEC-01 trial (one hour) |
| Thu Nov 19 | Engine specs: job queue, making room | Test 2, one day, as the `emulator-test` spec |
| Fri Nov 20 | Engine specs: save points, alarms (check the alarm table against the 1969 list first) | Mission Desk spec; one alarm record working end to end |
| Sat Nov 21 | The MCP server | Mission Desk: the other records, the rulebook, the bulletin |
| Sun Nov 22 | SimSup | Mission Desk: restart keypad, end-of-shift bridge |
| Mon Nov 23 | The dashboard, with the alarm reference page | Mission Desk: phone layout, sound switch, keyboard and screen-reader pass |
| Tue Nov 24 | App 2: sample app, hooks, the interrupt line | The Referee: recorder and translation (if Test 2 passed) |
| Wed Nov 25 | App 2: the full demo script, with HAMILTON on and off | The Referee: scoreboard |
| Thu Nov 26 | Thanksgiving. Overnight runs only; no decisions needed from Tarik | Same |
| Fri Nov 27 | Replay mode; Crew App packaging in its own repo | Connect the Mission Desk's button to the replay; the Referee as its second screen |
| Sat Nov 28 | The support-desk demo and the cross-agent check (one day) | Fix list from both tracks |
| Sun Nov 29 | Everything merged. Full run-through. Freeze: bug fixes only after today | Same |
| Nov 30 to Dec 2 | Video and write-up, following `docs/video-plan.md` | Same |
| Thu Dec 3 | Submit, a day early | |

Until the engine's alarms spec is finished, the Mission Desk reads its alarm definitions from a small stand-in file with the same shape. Swap it for the engine's export on Nov 23 and delete the stand-in.

**Three checkpoints.** At each one, tell Tarik plainly whether the item is working, show it running, and let him decide what happens next. Do not drop or shrink anything yourself.

- **End of Sat Nov 21:** the engine's property tests pass, and one Mission Desk record works end to end.
- **End of Wed Nov 25:** the agents demo runs from flood to crash-and-resume.
- **End of Fri Nov 27:** the replay runs with no Kiro login, and the Mission Desk's button opens it.

**Keep the entry submittable every night.** Whatever state the two tracks are in, main must build and its tests must pass, so that there is always something that could be submitted.

## 6b. The Mission Desk (the opening act)

**What it is in plain English:** a short game. The player is a flight controller during the Apollo 11 landing. Alarm records arrive one at a time. For each one the player looks at the evidence, checks the rulebook, chooses GO or ABORT, and signs. The clock runs and the fuel drains the whole time.

**The job it does for the entry:** it lets a judge feel how hard this call is for one person with a rulebook. Then the demo shows HAMILTON making the same kind of call for AI agents, automatically and many times a minute. It is the first 30 seconds of the video and the first thing a judge can click.

**The pictures:** `docs/mockups/mission-desk/` (`02-rulebook-open.png`, `03-restart-keypad.png`, `04-mobile-console.png`). Build to these.

**What one shift contains (keep it this small):**

- 11 alarm records, one decision at a time.
- Each record shows the alarm code, its 1969 name, what set it, and the file and line in the 1969 source it comes from.
- Attached evidence: how long since the same alarm last appeared, and whether guidance is still flying.
- Three checks the player can press: RADAR, COMPUTER, CREW. Some are "not available" on some records.
- A rulebook with six alarm definitions and the current mission rules. Opening it covers the evidence, so looking things up costs attention.
- One bulletin that changes a rule partway through the shift.
- One restart moment: the player has a few seconds to key in a program number on the keypad. GO and ABORT are disabled while it lasts.
- GO or ABORT, then SIGN & FILE. Choosing is reversible; filing is not.
- Up to five "procedure citations" for wrong or unsupported calls.
- A phone layout.

**The bridge to HAMILTON (this is what makes it part of the entry, so do not skip it):**

1. The game's rulebook reads from the same alarm reference data the HAMILTON engine exports. One list, used by both.
2. The end-of-shift screen says, in plain words: how many calls the player made, how long they took, and "HAMILTON makes these calls for AI agents without anyone at the desk." It lines up what the player did with what HAMILTON does:

| What the player did | What HAMILTON does |
| --- | --- |
| Looked up the alarm in the rulebook | Every alarm carries its plain meaning and what to do |
| Filed GO: safe to continue | Alarm level "noted" or "recovered" |
| Filed ABORT: stop and get help | Alarm level "stopped" |
| Keyed the program back in after a restart | A crashed agent asks "where was I?" and resumes |
| Checked how soon the alarm repeated | Stretch only: raise the level if the same alarm keeps repeating |

3. One button on that screen: "Now watch HAMILTON do it." It opens the App 2 replay.

**Honesty rules for the Mission Desk:**

- Alarm codes, names and source lines are real and must come from `reference/apollo-11/`, with file and line. The citation hook checks them.
- The rules, the bulletin, the timings and the telemetry are written for the game. Every screen that shows them says so, as the mockups do ("Authored training rule", "Illustrative telemetry", "Authored radio text").
- It is a training shift, not a recreation of the real landing. The real landing had five alarms; do not imply the 11 records happened.
- Real quotes only from `docs/apollo-facts.md`. Any invented radio line is labeled as authored. No AI voices of real people.
- Keep "Not affiliated with NASA" in the footer.

**How to build it:** one Kiro spec, `mission-desk`, using the prompt in `docs/kiro-prompts.md` ("Added Nov 18: the Mission Desk"), on Track B of the schedule in section 6. It is a web page with no AI and no server, in `apps/apollo/`. Build one alarm record working end to end first (arrive, inspect, consult, select, sign), show Tarik, then add the rest.

**Controls:** the keys, switches and readouts may come from the SPEC-01 component set, but only if the one-hour trial in `docs/spec01-trial-prompt.md` passes, including its license check. Until then, use plain accessible buttons. The paper pieces (alarm record, rulebook, bulletin) are always custom.

**If Test 2 passed (stretch):** the alarm on the first record comes from the emulator's own output instead of a written case file.

## 7. Second demo: the support desk

**What it is in plain English:** the same HAMILTON, running a pretend customer-support team instead of coding agents. It shows something the Kiro demo can't: an agent issues a refund, crashes, and its replacement does not refund the customer a second time.

**Why it's worth a day:** it proves HAMILTON isn't only for coding agents, and it answers the question "what if the crashed step had already charged someone?"

**It uses no AI.** The agents are small scripts, so it is cheap, fast and identical on every run. Label it "Simulation: scripted agents" on screen.

The four pieces:

1. `tickets.json`: about 40 made-up tickets. Lockouts and failed payments are critical, billing questions and refunds are normal, tagging and newsletter replies can wait.
2. Six pretend agents: scripts that ask HAMILTON for work, step through each ticket with a short delay, and save progress after every step.
3. A fake payment and email service that only writes lines to `outside-world.log`. That log is the proof.
4. A SimSup scenario: flood the queue, then crash the agent on one refund ticket the moment it saves "refund issued."

What the run must show: lockouts handled first, tagging paused, a plain alarm, and exactly one refund for the crashed ticket. With HAMILTON off, the same script shows two refunds.

Build it as one Kiro spec using the prompt in `docs/kiro-prompts.md` ("Spec: support-desk demo"). Its property test: for any crash point, no ticket is ever refunded twice.

**The 20-minute cross-agent check:** connect one agent that isn't Kiro (any tool that supports MCP) to the running HAMILTON service, have it ask for a task, and record the screen. If it works, the video may say "any agent that speaks MCP can use it." If it doesn't, the video doesn't say it.

If the support desk isn't working after one day, stop and tell Tarik; he decides whether it gets more time.

## 8. Getting the most out of Kiro

Judges ask about each feature below. Use every one for a real reason, and capture the evidence as you go.

| Kiro feature | How this project uses it | Evidence to save for the write-up |
| --- | --- | --- |
| **Specs** | One spec per behavior, requirements first. Run Analyze Requirements before approving. Even Test 2 is a spec. | The `.kiro/specs/` folders; one example where a requirement changed the design |
| **Property-based tests** | The eight promises in `docs/brief.md` become property tests, generated in each spec's design phase. | Every bug a property test caught that an ordinary test missed, with the failing example |
| **Steering** | Product, tech and structure files, plus two that load only for matching files: the Apollo map and the plain-English alarm rule. | A before-and-after: Kiro's answer without the Apollo map, then with it |
| **Hooks** | Engine tests on save, SimSup report on scenario change, Apollo source guard, citation check, build log on task complete, Referee rerun on engine change. In App 2: session-start check-in and the interrupt line. | The `.kiro/hooks/` files; one moment a hook caught a mistake |
| **MCP** | HAMILTON itself is an MCP server. Once it works, connect it to this workspace so the Kiro agents building HAMILTON check in with HAMILTON. | A screenshot of Kiro calling `next_task` while building HAMILTON |
| **Custom agents** | Three worth making: a reviewer that checks every change against the promise, an Apollo checker that verifies every 1969 citation, and the App 2 agents A, B and C. | The agent config files; one review comment that changed the code |
| **Kiro Crew** | Runs App 2's agents. Also hand finished specs to Crew's Task Runner to build overnight, and note what it got right and wrong. | A Task Runner run log; the Crew App repo |
| **Crew App** | HAMILTON's packaging: MCP server, check-in skill, agents, dashboard page, backend. | The `app.json` and an install-from-local-path recording |
| **Powers** | Stretch: package HAMILTON's MCP config and check-in skill as a Power for people not using Crew. | The `plugin.json` |
| **Surfaces** | IDE for specs and review, command-line tool for scripted agents and Test 1, Crew for multi-agent runs. | Two lines on how each one felt different |

Three habits that raise the Kiro score:

- **Compare spec-driven work with chat-only work once, on purpose.** Build one small piece from chat alone, then the same piece from a spec, and write down the difference. The write-up asks for exactly this comparison.
- **Let Kiro generate, then correct it in writing.** Every correction goes in the build log. "Kiro softened the promise; I restored the wording" is strong evidence of skilled use.
- **Use HAMILTON on itself.** Agents building HAMILTON while checking in with HAMILTON is the best single screenshot the entry can have.
- **Keep a real overload diary.** Any time Kiro or Crew hits a rate limit, stalls, queues work or repeats a step during this build, add a line to `docs/build-log.md` with the date and what happened. One real example in the video beats any claim. The write-up should also cite the public Crew issues in `docs/brief.md` ("Evidence the problem is real") and credit Crew for what it already handles.

## 9. Design note: make the 1969 side real

The Mission Desk looks like a paper-and-hardware desk: cream paper records, pale green-gray panels, dark readouts, one orange-red action key. Follow `docs/mockups/mission-desk/`. Sound is off by default with one visible switch, captions are always on, and every control works from the keyboard.

On the Referee screen, the left side should show what the emulator is actually doing, not an artist's impression: the real display digits and warning lights driven by the emulator's output, and the real job-slot numbers and priorities, each with a plain-English label beside it. The right side (HAMILTON) stays clean and modern. No flicker, and visual effects turn off when the viewer asks for reduced motion.

## 10. Emergency only: the cut order

The plan is to ship everything. This list exists so that, if a checkpoint in section 6 is missed, Tarik has a ready answer. Kiro never applies it without him.

1. The support-desk demo and the cross-agent check.
2. Mission Desk extras, in this order: sound, the phone layout, the restart keypad, the bulletin, then the number of records (11 down to 5).
3. Crew App packaging (use a plain MCP settings entry).
4. The "kill HAMILTON and watch the board come back" moment.
5. The Referee (the Mission Desk then carries the 1969 side alone).

Never cut: App 2's overload demo, the property tests, the replay mode judges can run, and the Mission Desk's end-of-shift bridge to HAMILTON. A Mission Desk without that bridge is a separate game, so if the bridge can't be built, cut the whole Mission Desk instead.

## 11. Where everything is

| What | Where |
| --- | --- |
| The project brief | `docs/brief.md` |
| Every prompt, in order | `docs/kiro-prompts.md` |
| Checked Apollo facts and sources | `docs/apollo-facts.md` |
| The video, scene by scene | `docs/video-plan.md` |
| Pictures of each screen | `docs/mockups/*.png` (the Referee is `Referee.png`) |
| Mission Desk pictures | `docs/mockups/mission-desk/` |
| SPEC-01 controls trial | `docs/spec01-trial-prompt.md` |
| Hackathon page | https://kiroween.devpost.com |

## 12. How to report to Tarik

Every report has four parts, in this order:

1. **The answer:** pass, partial or fail, in one sentence.
2. **What you did:** three to five short bullets, no jargon.
3. **What you couldn't check.**
4. **The decision he needs to make,** with your recommendation.
