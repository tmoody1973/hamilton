# Design: dashboard

- `model.ts`: pure functions that turn an engine board or a recorded frame into a `View`, build agent cards (ghost, working, idle, held back), and fold the board. All tested without a browser.
- `api.ts`: probes `/health`, follows `/events`, posts SimSup attacks, loads and plays a recording.
- `components.tsx`: banner, agent cards, job board, check-in log, SimSup panel, alarm reference, Without/With comparison.
- The browser bundle imports only `hamilton/alarm-reference` (pure data), never the engine, because `node:sqlite` cannot run in a browser.
- A recording holds one frame per 10 simulated seconds plus the run's alarms and log (`simsup record` writes it from the `app2_demo` scenario, HAMILTON on and off).

## Tests
Model: ghost and return, rate-limit card, folding keeps every task counted, replay filtering by time, headline. Render: banner text, ghost card, folded board, eight codes with five marked planned, Without/With comparison. Checked by eye with headless Chrome at frames 8, 21 and 30.

## Known limits
- The Without column's "behind N other tasks" counts tasks that are waiting or paused in that run.
- SimSup's crash button only queues a request; the replay driver (App 2) acts on it.
