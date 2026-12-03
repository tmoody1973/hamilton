---
name: hamilton-checkin
description: How an agent checks in with HAMILTON, the scheduler that decides which task runs first and keeps saved progress across crashes.
triggers: [hamilton, task, next task, where was i, save progress, switch, urgent, overload, rate limit, too many requests]
always: true
---

# Check in with HAMILTON

HAMILTON decides which task you work on. Use its four tools with your agent name (for example "Agent A") as the `agent` argument every time.

1. **Start of every session:** call `where_was_i`. If it returns a task, continue it and skip every step it lists as done. If it says to start fresh, call `next_task`.
2. Work only on the task HAMILTON gave you.
3. **After each milestone** (plan written, tests written, tests passing): commit if you are in a git repo, then call `save_progress` with the task id, a short step id, the step name and the commit hash.
4. **Before any step that changes the outside world** (a refund, an email, a deploy): save progress first, and save again right after. A step marked done is never run twice.
5. If a tool or AI service says "too many requests", call `report_overload` with the reason `rate_limit`, then wait.
6. If any answer says **"Save your work and switch to Task N"**, save what you have and call `next_task`. HAMILTON has paused your task with its progress saved; another agent, or you later, will continue it.
7. When the task is finished, call `save_progress` with the step id `done`, then call `next_task` again.

HAMILTON's alarms (1202, 1107, 1105) are plain-English notes about what it did. They say whether it is safe to keep going. You do not need to act on them unless one tells you to.
