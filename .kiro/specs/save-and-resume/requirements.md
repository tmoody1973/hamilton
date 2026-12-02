# Requirements: save-and-resume

HAMILTON's save points, in `packages/hamilton`. Source rules: `PHASE_TABLE_MAINTENANCE.agc` `PHASCHNG` (84-86), `RESTART_TABLES.agc` (28-40), `FRESH_START_AND_RESTART.agc` `PTBAD` (347-348, alarm 1107).

## User story
As a developer, when an agent crashes I want its replacement to continue from the last saved step and never repeat a finished one.

## Requirements (EARS)
1. WHEN an agent saves progress on a task it holds, with a step id, a step name and an optional git commit, THE scheduler SHALL record that step as done and as the task's latest save point.
2. WHEN an agent saves progress on a task it does not hold, THE scheduler SHALL refuse and change nothing.
3. WHEN an agent saves the step id `done`, THE scheduler SHALL mark the task `done` and free the slot.
4. WHEN an agent asks where it was, THE scheduler SHALL return its task, latest save point and completed steps; if it has none, "start fresh".
5. WHEN an agent has not checked in for 2 minutes, THE scheduler SHALL treat it as crashed, mark its task `held` with its save point intact, and make the task open to any agent.
6. WHEN a task with save points is handed to an agent, THE scheduler SHALL check every save point (checksum, order, no repeated step). IF one fails, THE scheduler SHALL discard it and everything after it, resume from the last good save point (or from the beginning), and raise alarm 1107. It SHALL never resume from a save point it cannot trust.
7. IN "off" mode, THE scheduler SHALL ignore save points: a crashed agent's task returns to the board and starts over.
8. Saving a step that is already recorded SHALL leave the task unchanged.

## Out of scope
Alarm wording (alarms spec).
