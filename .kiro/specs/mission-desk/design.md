# Design: mission-desk

## Layers
- `src/desk/` is pure TypeScript with no React: `types`, `shift` (parse and validate), `rules` (what the rules in force support), `desk` (a reducer), `keypad` (the restart state machine). Time is passed in on every action (`at`, seconds of play), never read from a clock, so any play-through can be replayed and scored the same way.
- `src/ui/` is React and only draws state and sends actions.
- `shifts/shift-01.json` is the shift: rules, bulletins, rulebook codes, and the records.
- `src/shift/check-citations.ts` checks every code, name, source mark, set-by and line in a shift file against `reference/apollo-11/`, and the pinned commit against the submodule.

## Rules model
A rule has a `kind` and an `effectiveAt` (clock seconds). Rules in force for a record are those with `effectiveAt <= record.arrivesAt`. Kinds:
- `guidance`: guidance LOST blocks GO and supports ABORT.
- `stopped`: an alarm whose level in the alarm reference is "stopped" blocks GO and supports ABORT.
- `checks`: any available check that DISAGREES (pressed or not) blocks GO and supports ABORT.
- `continuity` (bulletin B1): same code arriving 20 s or less after its previous arrival requires restart re-entry (step 2).
GO is supported when nothing blocks it. ABORT is supported when something supports it. So exactly one verdict is supported.

## Clock and propellant
The descent clock shows the record's authored arrival time plus the play time since it arrived. Propellant drains 1 per second of play time, plus 4 per check. It does not depend on the clock, so the order of arrivals is the same every play-through.

## The level of an alarm
Read from the engine's alarm reference (noted, recovered, stopped). That is the same data the dashboard shows and the same three levels HAMILTON raises.

## Controls
Plain accessible buttons styled to the mockups. The SPEC-01 trial (`docs/spec01-trial-prompt.md`) has not been run, so SPEC-01 components are not used.
