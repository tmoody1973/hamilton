# SimSup report

Each scenario runs twice against scripted agents (no AI): once with HAMILTON on, once off. One tick is 10 simulated seconds.

| Scenario | HAMILTON on | Urgent work done in (on) | Urgent work done in (off) | Steps redone after crashes (on) | (off) |
| --- | --- | --- | --- | --- | --- |
| flood | PASS | n/a | n/a | 0 | 0 |
| urgent | PASS | 40s | 60s | 0 | 0 |
| crash | PASS | n/a | n/a | 0 | 3 |
| bad_data | PASS | n/a | n/a | 0 | 0 |
| bad_save | PASS | n/a | n/a | 1 | 4 |
| rate_limit | PASS | n/a | n/a | 0 | 0 |
| kill_hamilton | PASS | n/a | n/a | 0 | 0 |
| all_at_once | PASS | 30s | 290s | 1 | 1 |
| app2_demo | PASS | 200s | 640s | 0 | 2 |

## flood

30 low-priority tasks pour in while three agents work. Nothing may be lost, and everything must finish.

- PASS: Every task finishes (all 36 done in 53 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 3 of 3)
- PASS: Every attack landed (all applied)

With HAMILTON off: everything finished in 530s, 0 steps redone, no alarms.

## urgent

Every agent is busy and a critical fix arrives. HAMILTON pauses the least important task, raises 1202, and the fix finishes fast.

- PASS: Every task finishes (all 4 done in 12 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 3 of 3)
- PASS: Every attack landed (all applied)
- PASS: Alarm 1202 raised (raised: 1202)
- PASS: Critical work done within 10 ticks (slowest took 4)

With HAMILTON off: everything finished in 120s, 0 steps redone, no alarms.

## crash

An agent crashes right after saving a step. Its replacement continues from the save point and no saved step runs twice.

- PASS: Every task finishes (all 3 done in 21 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 3 of 3)
- PASS: Every attack landed (all applied)

With HAMILTON off: everything finished in 240s, 3 steps redone, no alarms.

## bad_data

Garbled tasks arrive. The board refuses them and keeps working.

- PASS: Every task finishes (all 6 done in 13 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 3 of 3)
- PASS: Every attack landed (all applied)
- PASS: Garbled tasks refused (2 of 2 refused)

With HAMILTON off: everything finished in 130s, 0 steps redone, no alarms.

## bad_save

An agent crashes, and then its newest save point is damaged. HAMILTON refuses to trust it, raises 1107 and restarts the task from the last good save point.

- PASS: Every task finishes (all 2 done in 22 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 2 of 2)
- PASS: Every attack landed (all applied)
- PASS: Alarm 1107 raised (raised: 1107)

With HAMILTON off: everything finished in 250s, 4 steps redone, no alarms.

## rate_limit

An agent is told 'too many requests'. HAMILTON raises 1105 and holds that agent's new work while the others carry on.

- PASS: Every task finishes (all 6 done in 13 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 3 of 3)
- PASS: Every attack landed (all applied)
- PASS: Alarm 1105 raised (raised: 1105)

With HAMILTON off: everything finished in 130s, 0 steps redone, no alarms.

## kill_hamilton

HAMILTON itself is killed mid-run and restarted. The board comes back from SQLite and work finishes.

- PASS: Every task finishes (all 6 done in 13 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 3 of 3)
- PASS: Every attack landed (all applied)

With HAMILTON off: everything finished in 130s, 0 steps redone, no alarms.

## all_at_once

A flood, an urgent fix, a crash, garbled data, a damaged save point, a rate limit and a HAMILTON restart, all within a few ticks.

- PASS: Every task finishes (all 17 done in 39 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 3 of 3)
- PASS: Every attack landed (all applied)
- PASS: Garbled tasks refused (1 of 1 refused)
- PASS: Critical work done within 40 ticks (slowest took 3)

With HAMILTON off: everything finished in 380s, 1 steps redone, no alarms.

## app2_demo

The App 2 demo script: three agents on routine work, 30 more tasks flood in, the critical login fix arrives, the agent who takes it crashes right after saving 'tests written', and a new session carries on.

- PASS: Every task finishes (all 34 done in 61 ticks)
- PASS: A saved step never runs twice (0 repeats)
- PASS: Never more agents working than slots (peak 3 of 3)
- PASS: Every attack landed (all applied)
- PASS: Alarm 1202 raised (raised: 1202, 1202)
- PASS: Critical work done within 25 ticks (slowest took 20)

With HAMILTON off: everything finished in 710s, 2 steps redone, no alarms.

