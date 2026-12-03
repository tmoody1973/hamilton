---
inclusion: always
---
# Check in with HAMILTON

HAMILTON is the scheduler for this team of agents. It decides which task you work on. Use its five tools (`next_task`, `save_progress`, `where_was_i`, `report_overload`, `start_step`). Before any step that changes something outside this repo, call `start_step` and use the key it returns.

Your agent name is the text in the file `.hamilton-agent` at the repo root. Use it as the `agent` argument every time.

1. At the start of every session, call `where_was_i`. If it returns a task, check out the commit it names and continue. Skip every step it lists as done. If it says to start fresh, call `next_task`.
2. Work only on the task HAMILTON gave you.
3. After each milestone (plan written, tests written, tests passing): commit with the message `step: <milestone>` and a line `task: <task id>`, then call `save_progress` with the task id, a short step id, the step name and the commit.
4. If a tool or AI service tells you "too many requests", call `report_overload` with the reason `rate_limit`.
5. If you see "Save your work and switch to Task N" (from a hook or a tool answer), commit and save what you have, then call `next_task`.
6. When the task is finished, call `save_progress` with the step id `done`, then call `next_task` again.
