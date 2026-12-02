---
inclusion: always
---
# HAMILTON: repo layout

```text
packages/hamilton/       engine: plain TypeScript, SQLite board
packages/hamilton-mcp/   shared MCP service over HTTP plus board event stream
packages/simsup/         failure scenarios (JSON in scenarios/) and the report
packages/dashboard/      job board web page (live and replay)
apps/apollo/             App 1: Mission Desk (and Referee if Test 2 passes)
apps/kiro-agents/        App 2: sample-app/, backlog.json, replay mode
apps/support-desk/       scripted support-desk demo
reference/apollo-11/     1969 source (git submodule, read-only)
spikes/                  throwaway tests (interrupt-test, emulator-test)
docs/                    brief, prompts, facts, mockups, build-log, crew-check
.kiro/                   steering, specs, hooks (committed)
```

Each package has its own `package.json`, `tsconfig.json` and `src/`. Tests sit next to code as `*.test.ts`.
