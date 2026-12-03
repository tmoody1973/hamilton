# Referee: design

- `spikes/emulator-test/export-referee-runs.mjs` records 12 runs (6 key-interrupt rates x radar-style theft 0/13%). Only key interrupts and counter pulses are sent.
- `src/referee/translate.ts` turns slot lifetimes into agent tasks (priority number = top 5 bits of the priority word; 24+ critical, 12-23 normal, <12 can wait). A slot whose priority changes between readings counts as a new job.
- `src/referee/compare.ts` (Node only) runs the real engine, capacity 8, clock = emulator cycles, aging and silence off, and builds the scoreboard. Output: `referee/comparison.json` (`pnpm --filter apollo referee:build`).
- `src/referee/derive.ts` and `Referee.tsx` show the state at a chosen moment. The page never imports the engine.
- Known honest gaps: HAMILTON raises 1202 only when it pauses something for more important work; the 1969 Executive raised 1202 for any request with no free slot; a few slot readings show a priority word we cannot explain (shown as read).
