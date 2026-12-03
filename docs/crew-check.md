# Crew check (HANDOFF section 3b)

Checked Dec 2, 2026. Sources: Crew docs "System & storage" (page updated Nov 18, 2026), PR #10521, issues #16480 and #15615, and the Crew source file `src/kiro_crew/start_priority.py` on GitHub. Latest Crew release on GitHub today: v0.14.1. Crew is not installed on this machine (`kirocrew` command not found), so nothing here is "verified by trying it."

## Sources

- PR #10521, "queue, admit and recover work under overload": **merged Sep 16, 2026.** I could not match it to a release version from the release list, so the version is unverified.
- Issue #16480, queueing redesign: closed Nov 5, 2026. Its text describes two problems: spawns above the cap are refused or degraded, and more than two subagents throttle each other. It says nothing about priority.
- Issue #15615, a subagent re-run four times: closed Oct 2, 2026. Reported on kirocrew 0.8.0.3, before the PR. Its own text says the cause (a stall-recovery re-spawn) was "not verified." I did not find the fix.

## The four questions

1. **Order of waiting work.** Mostly arrival order (FIFO). The PR adds "fairness lanes" (weighted round-robin) so one session's fan-out does not starve another's, and waiting subagents are re-admitted in FIFO order. Separate from that, `start_priority.py` gives session starts two levels, FOREGROUND and BACKGROUND, with FOREGROUND served first (after 4 in a row, one waiting BACKGROUND start goes next). FOREGROUND means "a person is waiting on this start." *Verified in PR text and Crew source; not tried.*
2. **Can a user or agent mark a task urgent?** I found no per-task urgency setting. The only priority is the person-is-waiting flag above, set by Crew's own code, and it covers how session starts are ordered, not which backlog task runs first. *Verified in source for that module only; I did not search every Crew feature, so treat "no urgency setting" as unverified.*
3. **Does Crew pause a running task to make room?** I found no sign of it. When memory is critical, the docs say scheduled work defers and new work stays queued or is refused. A waiting subagent gives up its slot, but that is a task that is already waiting, not a running one being displaced. *Verified in docs and PR text; not tried.*
4. **After a crash or restart, can finished steps run twice?** The PR makes accepted work durable (a database file, with a "claim" that has a lease and generation check). Its tests say a retry-safe row is re-dispatched and a row with an unknown side effect is not. That addresses double-runs after a restart, but the PR describes tasks and steps, not an agent's own mid-task progress, and I did not test any of it. *Unverified in practice.* Issue #15615 shows a duplicate-run bug existed before the PR.

## Which row of the section 3b table

Between row 1 and row 2, leaning row 1. Crew has no per-task priority and no pausing of running work that I could find, but it does have a two-level start order (person-waiting first) and durable queues with restart recovery. That is more than the brief assumed.

What this changes for the pitch:

- Keep "Crew makes extra work wait safely; HAMILTON decides what goes first." It still holds.
- Do not say Crew has no priority at all. Say Crew orders session starts by whether a person is waiting, and HAMILTON orders the backlog by task importance.
- Credit Crew for durable queues and restart recovery, as the brief already does.
- "Finished steps never run twice" needs care. Crew now claims to avoid repeating work with unknown side effects. HAMILTON's difference is agent-level save points, not "Crew repeats work."

## Re-check against the installed Crew (Dec 3, 2026)

Crew 0.14.1 is now installed (`~/.local/bin/kirocrew`). I read its Python source under `~/.local/pipx/venvs/kirocrew/lib/python3.12/site-packages/kiro_crew`. Read, not tried, unless marked.

- **Session starts:** `start_priority.py` matches the GitHub copy: two levels, FOREGROUND (a person is waiting) before BACKGROUND, arrival order within each, and the oldest BACKGROUND start goes next after 4 FOREGROUND starts in a row (`_FOREGROUND_BYPASS_LIMIT = 4`).
- **Subagent admission:** `subagent_manager/admission/fairness.py` has the fairness lanes from PR #10521, so the PR shipped in 0.14.1. Lanes share capacity between sessions. They do not rank tasks by importance.
- **Work ledger:** `crew_log/projection_work.py` keeps items in creation order (`state["order"].append(item_id)`). I found no priority field on an item. The conductor agent decides what to dispatch next.
- **A person's message can cut in.** `dashboard/responsive_chat.py` says "Priority cancels a model turn, not a tool process." When the owner types into a busy crewmate's dashboard chat, that message is served first and the running model turn is cancelled. Nothing saves or resumes the cancelled work.
- **An agent can interrupt others by hand.** `session_broadcast` takes `mode` = `queue` or `steer` (`validation_parts/messaging_session_schemas.py`). The schema comment describes `steer` as "stop, now". `session_queue` lets an agent move its own queued messages earlier "by priority."
- **No urgency levels on tasks.** I searched the source for urgency and critical settings. The matches were memory-pressure levels, log severity and the auto-nudge wake (`decisions/points/nudge_wake.py`: none / next tick / now). None of them is a task importance level.

**What we can claim:** Crew orders waiting work mostly by arrival, with a person-waiting fast lane and manual interrupts. It has no automatic "most important task first" ranking, it doesn't pause a lower task at its next safe point and hand its slot to a more important one, and it doesn't hand an interrupted agent its saved progress. That is the gap HAMILTON fills.

**What we cannot claim:** that Crew can't interrupt work (it can, by hand: `steer`), or that Crew has no priority at all (starts and a person's messages have one).

## Not checked

- The changelog of the installed Crew version.
- The Crew docs pages "Subagents" and "Task Runner". The source search found no task urgency setting, but a setting could live in a part I didn't read (for example the bundled Node agent).
- None of this was tried live. It comes from reading the code.
