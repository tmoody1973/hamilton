# Referee: tasks

- [x] Record real runs (export script)
- [x] Translate to agent tasks, run the engine, build the scoreboard
- [x] Tests: data integrity, determinism, drift (committed JSON equals rebuild), engine limits, scoreboard rows
- [x] Page at `#/referee`, link from the end screen, axe clean, phone width
- [x] Hook: rerun the Referee test when `packages/hamilton/**` is saved
- [ ] Decide whether to chase the 03304/20000 priority readings
- [x] HAMILTON raises 1202 when work must wait with every agent busy, once per overload, as the 1969 Executive did for any request with no free slot (alarms spec 2a). Overflow runs now match on the overflow row.
