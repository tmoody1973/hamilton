# Requirements: simsup

SimSup, in `packages/simsup`, named after Apollo's simulation supervisors who threw failures at Mission Control. Its scenarios double as the test suite.

## Requirements (EARS)
1. EACH scenario SHALL be a small JSON file in `scenarios/` with a name, description, slot count, agents, starting tasks, attacks and expectations.
2. THE loader SHALL reject a malformed scenario with a message naming the file and the problem.
3. SimSup SHALL support eight attacks: `flood`, `urgent`, `crash`, `bad_data`, `bad_save`, `rate_limit`, `kill_hamilton`, `all_at_once`.
4. WHEN a scenario runs, THE runner SHALL drive scripted agents (no AI) on a fake clock against a file-backed engine, so `kill_hamilton` is a real restart.
5. THE runner SHALL run every scenario twice, with HAMILTON on and off, and print a pass/fail report in plain English.
6. FOR HAMILTON on, THE report SHALL check: every task finishes, no saved step runs twice, no more agents work than there are slots, every attack landed, each expected alarm was raised, garbled tasks were refused, and critical work finished within its limit.
7. FOR HAMILTON off, THE report SHALL show the same run's numbers for comparison, without pass/fail.
8. A scenario's result SHALL be the same on every run.
9. THE live service SHALL let the dashboard fire each attack at the running board (`POST /simsup/fire`), and SHALL queue `crash` requests for scripted agents to pick up (`GET /simsup/pending-crashes`).
10. WHEN a scenario file is saved, a hook SHALL rerun every scenario and refresh `report.md`.

## Honest limits
- `crash` in a live run only queues a request. Something that plays the agents (App 2's replay driver) must act on it.
- Off-mode numbers depend on the scripted agents' behavior. They show the difference in this script, not a measurement of real teams.
