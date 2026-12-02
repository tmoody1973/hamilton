# Requirements: kiro-agents-app (App 2)

Kiro coding agents sharing a backlog and checking in with HAMILTON, in `apps/kiro-agents`.

## Requirements (EARS)
1. `sample-app/` SHALL be a small to-do app with a login and its own `.kiro` folder. THREE of its tests SHALL fail on purpose: they are the bugs the backlog describes.
2. `backlog.json` SHALL hold 12 routine tasks (normal or can wait), each with named steps. The urgent task SHALL NOT be in it; it is in `urgent.json`, and SimSup injects it.
3. THE sample app's steering rule SHALL tell agents to call `where_was_i` first, work only on the task HAMILTON gives, commit with `step: <name>` and `task: <id>` then `save_progress` after each milestone, report rate limits, and switch when told.
4. THE sample app's MCP entry SHALL point at the one shared service, `http://localhost:4141/mcp`, with the four tools auto-approved.
5. A SessionStart hook SHALL tell the agent to call `where_was_i` first.
6. A PostToolUse hook SHALL run `scripts/ask-hamilton.mjs`, which asks `GET /urgent?agent=<name>` and prints the answer. A Stop hook SHALL run the same script with `--stop`, which exits 1 so the agent keeps working.
7. THE hook scripts SHALL never break the agent's work: if HAMILTON is down or the agent's name is unknown, they print nothing and exit 0 (except `--stop` when there is a real instruction).
8. THE agent's name SHALL come from `HAMILTON_AGENT` or the file `.hamilton-agent`, so the steering rule and both scripts use one name.
9. A git post-commit hook (`scripts/install-git-hooks.sh`) SHALL send `step:` commits to `POST /save-point`, never block a commit, and never overwrite someone else's post-commit hook.
10. `pnpm demo:replay` SHALL run the demo script with scripted agents (no AI, no Kiro login) that call the four real MCP tools and make real git commits on a fake clock, and SHALL give the same board every time.
11. THE replay SHALL support HAMILTON off (`--off`), a long crash that triggers the 2-minute silence rule (`--long-crash`), and SHALL leave the service on port 4141 for the dashboard unless `--exit` is given.

## What the demo script does
Backlog loads, three agents start; 30 routine tasks flood in; the urgent login fix arrives with every agent busy; HAMILTON flags one agent, which switches; SimSup shuts that agent down right after it saves "Tests written"; a new session asks "where was I?" and continues; the paused task comes back.

## Unverified until Test 1
Whether PostToolUse output reaches the agent. `spikes/interrupt-test/` is the test.
