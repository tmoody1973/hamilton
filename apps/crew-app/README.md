# HAMILTON for Kiro Crew

> Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost.

Kiro Crew makes extra work wait safely. HAMILTON decides what goes first, the way Apollo 11's computer did in 1969.

## What it adds to Crew

- **HAMILTON's service**, started by Crew when the app is enabled. It keeps the job board in the app's data folder, so it survives restarts and updates.
- **Four tools for your agents:** `next_task`, `save_progress`, `where_was_i`, `report_overload`.
- **A check-in skill** (`hamilton-checkin`) that teaches the routine: ask "where was I?" at the start, save after each milestone, switch when told, report "too many requests".
- **Agents A, B and C**, set up to work that way.
- **A HAMILTON page** in the dashboard: the job board, warning lights (COMP ACTY, 1202 FULL, 1105 RATE, HELD) driven by the live board, the latest plain-English alarm and what HAMILTON did.
- **A Cmd+K command**, "HAMILTON: start my next task".

## What HAMILTON does

- Urgent work runs first. If every agent is busy and more important work arrives, the least important running task is paused with its progress saved (alarm 1202). Work that cannot pause anything waits its turn, and HAMILTON says so once.
- A crashed agent's replacement asks "where was I?" and skips every saved step. A step marked done never runs twice. A save point that cannot be trusted is dropped, and the task restarts from the last good one (alarm 1107).
- An agent that hits a rate limit gets no new work for 30 seconds (alarm 1105).

## Install

Needs Kiro Crew 0.14 or newer and Node 22.5 or newer.

```bash
kirocrew app install https://github.com/tmoody1973/hamilton-crew-app
```

Then enable it from the App Store and trust it when Crew asks. The app runs its own backend, so Crew asks once.

Try it: open a chat with `hamilton-agent-a` and say "Check in with HAMILTON". Tasks can be added with `curl -X POST http://127.0.0.1:9141/tasks -H 'content-type: application/json' -d '{"id":"1","title":"Fix the login bug","priority":"critical"}'`.

## Source and license

Built from the HAMILTON monorepo, https://github.com/tmoody1973/hamilton (`apps/crew-app`). `backend/hamilton-server.mjs` is HAMILTON's service bundled into one file; it includes the MCP TypeScript SDK and its dependencies (MIT). MIT license.
