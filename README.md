# HAMILTON

Apollo 11's computer survived overload in 1969. HAMILTON gives AI agent teams the same moves.

When a team of AI agents is buried in work, HAMILTON decides what goes first, pauses low-priority work without losing it, lets a crashed agent resume from saved progress without repeating finished steps, and says what it did in plain English.

> Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost.

Built for the Kiroween 2026 hackathon (Resurrection category), entirely in Kiro.

## Status

Early build. See `HANDOFF.md` for the plan and `docs/build-log.md` for progress.

## Pieces

| Piece | Where |
| --- | --- |
| Engine (priority, load shedding, save points, alarms) | `packages/hamilton` |
| MCP server agents check in with | `packages/hamilton-mcp` |
| SimSup, the failure injector | `packages/simsup` |
| Dashboard | `packages/dashboard` |
| Mission Desk game and Referee | `apps/apollo` |
| Kiro agents demo | `apps/kiro-agents` |

## Setup

```bash
git clone --recurse-submodules https://github.com/tmoody1973/hamilton.git
cd hamilton
pnpm install
pnpm test
```

Needs Node 22.5 or newer and pnpm. The `reference/apollo-11` folder is NASA's 1969 source, kept unedited as a git submodule.

## Credits

Apollo 11 source via [chrislgarry/apollo-11](https://github.com/chrislgarry/apollo-11) (public domain). Not affiliated with NASA. Prior art in agent coordination: Rhizome MCP, Concurrent Agent MCP, agent-tasks. Kiro Crew already handles queueing and restart recovery; HAMILTON adds priority.

License: MIT.
