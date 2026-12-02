# Design: load-shedding

- Shedding runs inside `addTask` after the task is stored. It never runs when a slot is free (the new task will simply be handed out) and never in off mode.
- The switch is two-phase because MCP only answers when an agent calls: phase 1 (at arrival) reserves the task and raises 1202; phase 2 (at the agent's next `nextTask`) pauses the victim and starts the urgent task. The victim stays `running` and owned until phase 2, so slot counts never exceed capacity.
- A reserved task is invisible to other agents' `nextTask`.
- If the victim finishes before the switch, the agent simply receives the reserved task.

## Correctness properties
- P1 Critical work finishes: for any mix of arrivals, slot limits and crash points, every critical task completes (scripted agents, `sim.ts`).
- P2 Nothing is lost: at every moment, every accepted task is waiting, running, paused, held or done; the count never drops.
- Extra: a paused task keeps its completed steps and save point (checked in `load-shedding.test.ts`).

## Apollo
`EXECUTIVE.agc` 207-208 (1202), `CHANG1` 72, `JOBSLEEP` 90, `JOBWAKE` 97.
