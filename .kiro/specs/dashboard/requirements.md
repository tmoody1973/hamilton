# Requirements: dashboard

The job board web page, in `packages/dashboard` (Vite + React). Look: `docs/mockups/KiroAgents.png` and `Transition.png`.

## Requirements (EARS)
1. THE dashboard SHALL show every task with its priority, holder, status and latest save point, sorted running first, then held, paused, waiting; done tasks are counted, not listed.
2. WHEN the board is long, THE dashboard SHALL fold the tail into "+ N more routine tasks" rows, and SHALL always list running and held tasks.
3. THE dashboard SHALL show an alarm banner with the latest alarm's code, plain-English sentence, level and what to do; when there is no alarm it SHALL say the board is quiet.
4. THE dashboard SHALL show a card per agent. WHEN an agent has gone quiet and its task is held, its card SHALL fade to a dashed "ghost"; WHEN it holds a task again, the card SHALL return to full color.
5. THE dashboard SHALL show the check-in log in plain English, newest first.
6. THE dashboard SHALL show an indicator for whether HAMILTON is on or off.
7. THE dashboard SHALL have an "Alarm reference" page listing all eight codes with the 1969 meaning, the agent meaning, level, what to do and the 1969 source line; planned codes SHALL be marked "planned".
8. IN live mode, THE dashboard SHALL follow `GET /events` and SHALL offer SimSup buttons (flood, urgent fix, crash, garbled task, damaged save point, rate limit, kill HAMILTON) and an on/off switch.
9. IN replay mode, THE dashboard SHALL play a recorded run with no server and no login: play, pause, scrub, restart, switch between HAMILTON on and off, and a Without/With comparison. Alarms and log entries SHALL appear only once their time has come.
10. WHEN no live HAMILTON answers, THE dashboard SHALL fall back to the bundled recording and say so; the page SHALL label it "Recorded demo, scripted agents".
11. THE dashboard SHALL use large type (readable in a 1080p recording), work from the keyboard, and turn motion off for reduced-motion users.
12. `?replay=<url>`, `?frame=N`, `?run=off` and `?api=<url>` SHALL select the source, a starting frame, a starting run and the service address.

## Not in scope
Mission Desk and Referee screens (apps/apollo). Authentication.
