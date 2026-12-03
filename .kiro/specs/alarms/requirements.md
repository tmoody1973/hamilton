# Requirements: alarms

HAMILTON's alarms, in `packages/hamilton`. The 1969 list is `ASSEMBLY_AND_OPERATION_INFORMATION.agc` lines 896-1022. The brief's table was checked against it on Dec 2, 2026 (see `docs/brief.md`).

## User story
As a developer, when HAMILTON steps in I want one plain sentence telling me what it did and whether to worry.

## Requirements (EARS)
1. EVERY alarm SHALL have a code, one plain-English sentence, a level (`noted`, `recovered`, `stopped`) and a "what to do" line.
2. WHEN load shedding picks a victim, THE system SHALL raise 1202 (recovered).
2a. WHEN a task arrives, every agent is busy, and nothing running is less important than it (so nothing can be paused for it), THE system SHALL raise 1202 (recovered) once for that overload, saying the task must wait and nothing is lost. The 1969 Executive raised 1202 for any request with no free slot (`EXECUTIVE.agc:207-208`). THE system SHALL NOT raise it again until the overload has ended, meaning a moment when an agent is free and no task is waiting or paused.
3. WHEN a save point fails verification, THE system SHALL raise 1107 (recovered).
4. WHEN an agent reports `reason: "rate_limit"`, THE system SHALL raise 1105 (noted) and give that agent no new task until it checks in at least 30 seconds later.
5. THE system SHALL NOT raise a code the alarm reference marks "planned".
6. THE system SHALL export the full alarm reference (all eight rows, each marked live or planned, with the 1969 meaning, the HAMILTON meaning, level, what to do and the 1969 source) as data for the dashboard and the Mission Desk.
7. A `stopped` alarm SHALL NOT be raised while the task it names is running.
8. EVERY intervention (pause, crash detected, resume, hold) that has no live code SHALL appear in the plain-English activity log, not as an alarm.
9. Alarms and log entries SHALL reach subscribers through an event stream.

## Interpretation to confirm
The brief says every intervention produces an alarm but only three codes are live. This spec keeps alarms to the three codes and sends the rest (crash detected, task resumed, task paused) to the activity log.
