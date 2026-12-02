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

## Not checked

- Whether PR #10521 shipped in the version Tarik has installed (no Crew install here).
- The changelog of the installed Crew version.
- Whether any Crew setting lets a user mark a task urgent. Worth one search of the Crew docs "Subagents" and "Task Runner" pages.
