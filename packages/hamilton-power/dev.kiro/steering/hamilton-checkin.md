---
inclusion: always
---
# Check in with HAMILTON

This workspace's agents are scheduled by HAMILTON. Follow the `hamilton-checkin` skill: call `where_was_i` at the start of every session, work only on the task HAMILTON gives you, call `save_progress` after each milestone and before and after any step that changes the outside world, call `report_overload` with `rate_limit` on "too many requests", and switch when told "Save your work and switch to Task N". Use the same agent name every time (for example the text in `.hamilton-agent`).
