# 1202: GO — the Mission Desk

A short game that opens the HAMILTON demo. You are a flight controller on a training shift. Eleven alarm records arrive one at a time. For each one you inspect the evidence, consult the rulebook, choose GO or ABORT, and sign. The clock runs and propellant drains the whole time. At the end, the game lines up what you just did by hand with what HAMILTON does for AI agents, and sends you to the replay.

```bash
pnpm --filter apollo dev      # http://localhost:5174
pnpm --filter apollo test     # 76 tests, including property-based tests
pnpm --filter apollo check-shift   # checks every 1969 citation against reference/apollo-11
```

Add `?freeze` to the address to stop the clock (useful for screenshots).

## What is real, and what is written for the game

| Real, from `reference/apollo-11` | Written for the game (and labeled on screen) |
| --- | --- |
| Alarm codes, 1969 names, "set by", source marks, file and line | The rules, bulletin B1 and its 20-second threshold |
| The alarm definitions in the rulebook (from the HAMILTON alarm reference) | Telemetry, check results, timings, radio text |

It is a training shift, not the real landing. The real landing had five alarms. The rules are authored and are not Apollo flight rules. Not affiliated with NASA.

## How it is built

- `src/desk/` is plain TypeScript with no React and no clock. Every action carries the time, so any play-through can be replayed and scored the same way.
- `shifts/shift-01.json` is the shift. `pnpm check-shift` (also a Kiro hook on save) checks every citation in it against the pinned Apollo source.
- The rulebook reads its six alarm definitions from `packages/hamilton`'s alarm reference, the same list the dashboard shows.

## The bridge to HAMILTON

The end screen's "Now watch HAMILTON do it" opens the App 2 replay on the dashboard. By default that is `http://localhost:5173/?replay=./recordings/app2-demo.json`. When both apps are hosted together, set `VITE_REPLAY_URL` at build time.

The replay shows scripted agents (no AI) in a crisis. The fifth row of the comparison table, raising an alarm level when the same alarm keeps repeating, is a stretch goal and HAMILTON does not do it yet. The screen says so.

## Accessibility

Checked with axe-core on the intro, a record, the rulebook (both tabs), a record with the bulletin, the restart, and the end screen, at desktop and phone width: no violations. The whole shift, including the restart, can be played with the keyboard alone. Keys: `L` rulebook, `B` bulletins, `G` GO, `A` ABORT, `Enter` sign and file, `Esc` close the book; during a restart, `V`, digits, `Enter`, `Backspace`. Sound is off by default. Captions are always on.
