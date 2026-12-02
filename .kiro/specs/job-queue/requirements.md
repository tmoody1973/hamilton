# Requirements: job-queue

HAMILTON's job queue, in `packages/hamilton`. Source rule: `EXECUTIVE.agc` `FINDVAC`/`CORFOUND`/`SPECTEST` (highest-priority job runs next).

## User story
As an agent team, I want waiting work handed out by importance, so that urgent work starts first and nothing waits forever.

## Requirements (EARS)
1. WHEN a task is added with an id, title and priority (`critical`, `normal` or `can_wait`), THE board SHALL store it as `waiting`.
2. WHEN a task has a missing id, an empty or over-long title, an unknown priority, or an id already on the board, THE board SHALL reject it, change nothing, and say why.
3. WHEN an agent asks for its next task AND a slot is free, THE scheduler SHALL give it the open task with the highest effective priority; ties go to the task that arrived first.
4. THE effective priority SHALL be the base priority (critical 100, normal 50, can_wait 10) plus 1 for every 30 seconds the task has waited.
5. THE scheduler SHALL never let one task be held by two agents, nor one agent hold two running tasks.
6. WHEN every slot is full, THE scheduler SHALL give no new task and say that every slot is busy.
7. WHEN HAMILTON restarts, THE scheduler SHALL restore every task, owner, save point, agent and setting from SQLite.
8. IN "off" mode, THE scheduler SHALL hand out waiting tasks in arrival order and ignore priority.
9. THE scheduler SHALL take the current time as an argument on every call and never read the clock.

## Out of scope
Pausing running work (load-shedding), save points (save-and-resume), alarms.
