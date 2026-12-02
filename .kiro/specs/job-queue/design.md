# Design: job-queue

## Shape
- `Hamilton` class (`src/hamilton.ts`) over a SQLite file (`node:sqlite`, loaded via `createRequire` because Vite cannot resolve `node:sqlite`). Every method writes through; there is no in-memory copy, so a restart cannot lose anything.
- Tables: `tasks`, `agents`, `meta`. Every public method takes `now` (milliseconds).
- `nextTask(agent, now)` returns the agent's current task if it has one, else the best open task, else "none" with a reason.
- Open tasks are `waiting`, `paused` or `held` and not reserved for another agent.

## Effective priority
`base + floor((now - waitingSince) / 30000)`. `waitingSince` resets when a task goes back to the board, so a long-running task is not penalized on its return.

## Correctness properties (each a property test, fast-check)
- P4 Priority order holds: the task `nextTask` returns has an effective priority at least that of every other open task.
- P5 One owner at a time: after any sequence of calls, no task has two owners and no agent owns two running tasks.
- P6 Nothing waits forever: with a finite set of tasks, scripted agents finish every task.
- P8 The board survives HAMILTON: reopening the database gives an identical board.

## Apollo
`EXECUTIVE.agc` `CORFOUND` (167) and `SPECTEST` (180): highest active priority is compared and wins. Aging has no Apollo counterpart.
