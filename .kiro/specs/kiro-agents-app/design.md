# Design: kiro-agents-app

- Hook formats were checked against Kiro's docs and its hook tool: triggers `SessionStart`, `PostToolUse`, `Stop`; actions `command` and `agent`. Kiro's hook tool lists stdout as reaching the model only for SessionStart, PreTaskExec, PreCompact, PostCompact and UserPromptSubmit, so the interrupt line has a second route (Stop, exit 1) and a third built into the MCP answers (`save_progress` and `next_task` carry the switch instruction).
- `replay.ts` starts the real service in-process with a fake clock, connects agents with the real MCP client, and makes real git commits with fixed dates so commit hashes repeat. Agents follow what tools tell them: the "skip these steps" list comes from the tool answer, so HAMILTON off really does make the crashed agent start over.
- The whole backlog is loaded before the agents start. Loading normal tasks while every agent is busy would pause routine work and raise 1202 early (the engine pauses for any higher-priority arrival).
- Tests run the hook scripts as child processes against a real running service. They are async, since a blocking call would freeze the in-process server.

## Correctness properties (tested)
- With HAMILTON on, no step runs twice, the urgent task finishes within 16 ticks, there is exactly one alarm (1202), and the crashed agent resumes skipping the two saved steps.
- With HAMILTON on and a long crash, another agent takes the held task and still repeats nothing.
- With HAMILTON off, there is no alarm, the urgent task finishes more than 15 ticks later, and at least two steps are redone.
- Two runs give identical boards.
