# Side effects: design

- Table `step_starts(task_id, step_id, step_name, agent, started_at, attempts)`, key `(task_id, step_id)`. Cleared by `saveProgress` for that step and by `reset`.
- Key: `hamilton-` + first 24 hex chars of sha256(task id, step id). Stable across attempts, sessions and restarts; not guessable from outside the task.
- `Task.pendingStep`: the oldest start without a save, or null. It travels with the task, so `next_task`, `where_was_i`, the board and the dashboard all see it.
- `startStep` result: `go` (key, attempt, `retry` true when it was started before) | `done` | `refused` (reason).
- In off mode there are no save points, so `start_step` returns `go` with no key and no tracking. The benchmark uses this as "no protection".
- MCP tool `start_step`. The tool text says when to use it: before any step that changes something outside the code (payments, emails, deploys, tickets).
