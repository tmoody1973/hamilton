# Requirements: hosted-demo

HAMILTON's service, runnable on a public address (the Hetzner server, through Coolify) without letting strangers change the board.

## Requirements (EARS)
1. WHEN a write token is set, THE service SHALL require `Authorization: Bearer <token>` on every route that changes the board: all of `/mcp`, `/urgent`, `/save-point`, `/tasks`, `/mode`, `/capacity` and the SimSup routes. It SHALL answer 401 with a plain-English reason and `WWW-Authenticate: Bearer`.
2. THE service SHALL keep `/health`, `/board`, `/events` and `/alarm-reference` open to read.
3. THE service SHALL NOT accept the token from a URL.
4. THE service SHALL compare tokens without leaking where they differ.
5. IF the service is told to listen on a non-loopback address without a token, THEN it SHALL refuse to start and say why. A token shorter than 16 characters SHALL be refused.
6. THE service SHALL limit how many dashboards follow `/events` at once (default 100) and answer 503 beyond that.
7. WHEN the board has been idle for the configured time and has content, THE service SHALL clear it (tasks, save points, agents, alarms, log), keep the slot count, turn HAMILTON on, and add one log line. It SHALL NOT clear an empty board, and SHALL NOT clear while there is activity.
8. THE hook scripts SHALL send `HAMILTON_TOKEN` as a header when set, never print it, never block a commit, and never keep an agent working by mistake when refused.
9. THE dashboard SHALL accept the token only from the URL fragment, keep it in memory, remove it from the address bar, hide SimSup's buttons from visitors to a remote service, and offer the recorded demo when the live board is empty.
10. THE server SHALL ship as a container that runs as a non-root user, listens on `0.0.0.0` inside the container, stores its board on a `/data` volume, reports health, and holds only Node and one bundled file.

## Verified by running it
The image was built and run with Docker: refuses to start without a token; 401 without it, 200 with it; the board survives a container restart and a replaced container (same volume); healthcheck reports healthy; runs as `node`; MCP initialize works with the token.

## Not verified
Coolify steps (followed from its docs, not run). The Hetzner server was only read, never changed. Kiro's `mcp.json` accepting `headers` for a URL server.
