# Design: simsup

- `scenario.ts` parses and validates; `all_at_once` expands into seven attacks.
- `runner.ts` turns `flood` and `urgent` into scripted tasks with an arrival tick, `crash` into the simulator's crash list, and applies `bad_data`, `bad_save`, `rate_limit` and `kill_hamilton` at their tick through the simulator's `beforeTick` hook. `bad_save` waits until some task has a save point, then damages it.
- A crash can name an agent or `"*"` (whoever holds the task), so the HAMILTON-off run is fair when a different agent takes the task.
- `report.ts` builds the on/off comparison; `cli.ts` writes `report.md` and `report.json` and exits 1 on any failure.
- `routes.ts` is plugged into the MCP service as `extraRoutes`.

## Scenarios
flood, urgent, crash, bad_data, bad_save, rate_limit, kill_hamilton, all_at_once, app2_demo (the App 2 script from the brief).

## Tests
Every attack has a scenario; malformed files are rejected; all scenarios pass with HAMILTON on; the demo beats HAMILTON-off on urgent latency and on work lost; a failing expectation is reported as a failure; results are deterministic; live routes are tested against the real service.
