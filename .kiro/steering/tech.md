---
inclusion: always
---
# HAMILTON: tech rules

Stack: TypeScript on Node 22.5+, pnpm workspaces, Vitest, fast-check (property tests), SQLite via `node:sqlite`, the official MCP TypeScript SDK, Vite + React for web pages.

- The engine in `packages/hamilton` is plain TypeScript with no AI calls.
- Time is passed in, never read from the clock, so tests can replay any moment.
- Every engine requirement gets a property-based test.
- HAMILTON's board is stored in SQLite and must survive a restart.
- A step marked done is never run again.
- One shared MCP service at `http://localhost:4141/mcp`. Never start one server per agent.
- Test code goes in `spikes/`. It is throwaway and nothing there ships.
- Never edit `reference/apollo-11/` and never add `.kiro` to `.gitignore`.
- GPL emulators (webAGC, yaAGC) stay inside `spikes/`. Do not copy their code into the product.
- Append a line to `docs/build-log.md` after every finished step.
