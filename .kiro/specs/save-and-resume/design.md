# Design: save-and-resume

- `save_points` table: one row per finished step, in order, with `idx`, `step_id`, `step_name`, `git_commit`, `time` and a SHA-256 checksum of `(taskId, idx, stepId, stepName, commit, time)`. Completed steps are the trusted rows; the latest save point is the last row.
- Verification walks rows in order: index contiguous from 0, checksum valid, step id unique. The first failing row and all after it are deleted, because later steps depend on it.
- Crash detection: `sweep(now)` runs on every call and on a timer in the service. An agent silent for `silenceMs` (120000) that owns a running task or a reservation is treated as crashed.
- `whereWasI` reclaims a held task whose last owner is the asking agent (new session, same name) when a slot is free.
- `corruptLatestSavePoint(taskId)` exists for SimSup's `bad_save` attack. It is the only way to damage a row.
- Honest limit: if an agent finishes a step's work but crashes before calling `saveProgress`, that step runs again. The check-in rule tells agents to save before and after steps that change the outside world.

## Correctness properties
- P3 Resume never goes backward: after any crash, the resumed task's completed steps include every step saved before the crash.
- P7 Finished steps never repeat: in scripted runs with crashes, no saved step is executed again.
- Damaged save point is never resumed from: after `corruptLatestSavePoint`, the next hand-out discards it, raises 1107, and the returned completed steps contain no untrusted step.

## Apollo
`PTBAD` (`FRESH_START_AND_RESTART.agc` 347-348): `TC ALARM`, `OCT 1107`, then a fresh restart path.
