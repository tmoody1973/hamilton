# Design: alarms

- `alarm-reference.ts` holds the table as data, one source for the engine, dashboard and Mission Desk. `LIVE_CODES` is derived from it; `raiseAlarm` throws on any other code.
- `alarms.ts` builds each sentence. Sentences follow `.kiro/steering/plain-english.md`: what HAMILTON did, then whether it is safe to keep going.
- Alarms and log entries are stored in SQLite and pushed to `subscribe` listeners.
- Rate limit: `rate_limited_until = now + 30000` on the agent. A check-in before that time is still a heartbeat but does not lift the hold. A check-in after it clears the hold.

- Waiting 1202 (2a): `shed` finds no victim and raises 1202 with its own sentence and "what to do" line. A board setting `overload` marks the episode so it fires once; it is cleared when a call ends with a free agent and no waiting or paused task. Level stays `recovered` so each code keeps one level in the reference.
## Correctness properties
- Every alarm has all four parts (non-empty code, sentence, level, action), for any scenario.
- A stopped alarm is never raised while its task is running (guarded in `raiseAlarm`; tested by direct attempt).
- After 1105, `nextTask` for that agent returns nothing for any call time before the hold ends.
- Only live codes are ever stored.

## Apollo
Levels follow the 1969 list's markers: `*` abort with software restart (1201, 1202, 1203, 1210 are recovered), `**` more serious (1204 stopped), unmarked alarms are non-abortive (noted).
- At most one 1202 per overload episode when nothing could be paused; and a task that waits is never lost.
