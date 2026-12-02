# Requirements: load-shedding

HAMILTON's load shedding, in `packages/hamilton`. Source rule: `EXECUTIVE.agc` lines 207-208 (no free core set raises 1202) and `CHANG1`/`JOBSLEEP` (a job is suspended so a higher-priority one can run). One deliberate upgrade: Apollo discarded the work; HAMILTON pauses it.

## User story
As a developer, when every agent is busy and urgent work arrives, I want the least important running task paused, not dropped, so the urgent task starts now and the paused one resumes later.

## Requirements (EARS)
1. WHEN every slot is full AND a task arrives whose base priority is higher than that of at least one running task, THE scheduler SHALL pick the running task with the lowest effective priority (latest arrival on ties) that is not already being switched.
2. WHEN a victim is picked, THE scheduler SHALL reserve the arriving task for the victim's agent, flag that agent to save and switch at its next check-in, and raise alarm 1202.
3. WHEN the flagged agent next asks for a task, THE scheduler SHALL mark the victim `paused` with its save point intact, free the agent, and give it the reserved task.
4. WHEN the flagged agent calls `urgent`, THE scheduler SHALL answer "Save your work and switch to Task <id>"; otherwise it SHALL answer nothing.
5. WHEN the flagged agent saves progress, THE scheduler SHALL include the same switch instruction in its answer.
6. WHEN room appears, THE scheduler SHALL offer paused tasks by effective priority like any other open task. A paused task is never dropped.
7. WHEN the flagged agent goes silent before switching, THE scheduler SHALL release the reservation so the urgent task is open to any agent.
8. IN "off" mode, THE scheduler SHALL never pause or reserve anything and SHALL raise no alarms.

## Out of scope
Alarm wording and levels (alarms spec).
