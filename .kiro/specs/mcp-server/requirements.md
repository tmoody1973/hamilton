# Requirements: mcp-server

The HAMILTON engine as one shared MCP service in `packages/hamilton-mcp`, at `http://localhost:4141/mcp`.

## Requirements (EARS)
1. THE service SHALL run as one process with one engine, so every agent that connects sees the same board.
2. THE service SHALL offer four tools: `next_task`, `save_progress`, `where_was_i`, `report_overload`, with the inputs and outputs in `docs/brief.md`. (Dec 3, 2026: a fifth, `start_step`, added by spec `side-effects`.)
3. EVERY tool description SHALL be plain English. `where_was_i` SHALL say: "Call this first if you are starting a session and may have been working on something before."
4. EVERY tool call SHALL count as a check-in for the agent named in it.
5. `report_overload` SHALL take an optional reason; `rate_limit` raises alarm 1105.
6. WHEN a tool is refused (for example saving a task the agent does not hold), THE service SHALL return an error result that says why in plain words.
7. THE service SHALL answer `GET /urgent?agent=<name>` with nothing or "Save your work and switch to Task <id>".
8. THE service SHALL accept `POST /save-point` (agent, task, commit, step) and record it as that agent's save point.
9. THE service SHALL stream every board change, alarm and log entry to dashboards over `GET /events` (server-sent events), starting with the full board.
10. THE service SHALL listen on 127.0.0.1 only, and SHALL reject bodies over 1 MB and malformed JSON with a 400.
11. THE service SHALL look for silent agents on a timer, because an agent that crashed cannot trigger the check itself.
12. THE service SHALL read the real clock; the engine SHALL only ever be handed the time.
13. `pnpm hamilton serve` SHALL start it, using `HAMILTON_DB`, `PORT` and `HAMILTON_CAPACITY` from the environment.

## Added endpoints (for the dashboard and SimSup)
`GET /board`, `GET /alarm-reference`, `POST /tasks`, `POST /mode`, `POST /capacity`, `GET /health`.
