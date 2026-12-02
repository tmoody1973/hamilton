# Requirements: mission-desk (App 1, the opening act)

A short game in `apps/apollo` (Vite + React, no AI, no server). The player is a flight controller on a training shift: alarm records arrive one at a time, the clock runs and propellant drains, and the player makes the GO or ABORT call by hand. It ends with a bridge to HAMILTON making the same kind of call for AI agents. Source of truth: HANDOFF.md section 6b. Pictures: `docs/mockups/mission-desk/`.

## Honesty rules
- Alarm codes, names, "set by", source marks and source lines are real and come from `reference/apollo-11/` (file and line). A hook checks them whenever a shift file is saved.
- Rules, bulletins, timings, telemetry, check results and radio text are written for the game, and every screen that shows them says so ("Authored training rule", "Illustrative telemetry", "Authored radio text").
- It is a training shift. The real landing had five alarms. The 11 records did not happen.
- Footer on every screen: "Authored scenario. Illustrative telemetry. Not affiliated with NASA."

## Requirements (EARS)
### The record
1. WHEN an alarm record arrives, THE desk SHALL show its code (five digits), its 1969 name, what set it, its source mark, the clock time it arrived, the file and line in the 1969 source, and a link to that line on GitHub at the pinned commit.
2. WHEN a record arrives, THE desk SHALL keep the descent clock and propellant running.
3. THE desk SHALL show attached evidence: how long since the same code last arrived (or that it is the first), and whether guidance is still flying.
4. THE desk SHALL offer three checks, RADAR, COMPUTER and CREW. A check that is not available for the record SHALL say so before it is pressed. WHEN an available check is pressed, THE desk SHALL reveal its result, charge 4 seconds of propellant, and keep the result for that record.
### The rulebook
5. THE rulebook SHALL list six alarm definitions read from the alarm reference data exported by `packages/hamilton` (not a second copy), and the mission rules in force.
6. WHILE the rulebook is open, THE desk SHALL cover the evidence and the checks, SHALL keep the instruments and propellant visible and running, and SHALL still show which case and code is being consulted.
### The call
7. THE player SHALL select GO or ABORT; selecting SHALL be reversible. WHEN the player presses SIGN & FILE with a verdict selected, THE desk SHALL lock the verdict, and a filed verdict SHALL never change afterwards.
8. WHEN a verdict is filed, THE desk SHALL score it against the rules in force at the time that record arrived, using all of the record's evidence including checks the player did not press.
9. IF the rules did not support the verdict, THEN THE desk SHALL issue a procedure citation that names the rule. FIVE citations SHALL end the shift.
10. WHEN the last record is filed, or propellant reaches zero, or the fifth citation is issued, THE desk SHALL end the shift.
### Bulletin, restart (added in step 2)
11. WHEN a bulletin takes effect, THE desk SHALL apply its rule to every record that arrives after it and to none that arrived before it.
12. WHILE a restart is in progress, THE desk SHALL disable GO, ABORT and SIGN & FILE, and SHALL show the keypad. Keying VERB 37 ENTR 65 ENTR SHALL be accepted; anything else is an operator error. Missing the 6-second window SHALL earn one citation.
### End of shift (added in step 3)
13. THE end-of-shift screen SHALL show calls made, time taken, citations, and a table lining up what the player did with what HAMILTON does, with one button, "Now watch HAMILTON do it", that opens the App 2 replay.
### Access
14. Sound SHALL be off by default with one visible switch; captions SHALL always be on; every control SHALL work from the keyboard; a phone layout SHALL work at 390 px with controls at least 44 px.

## Properties (property-based tests)
- A filed verdict never changes.
- A bulletin never affects a record that arrived before it took effect.
- The same shift file and the same inputs always give the same score.
- Every alarm code in a shift file exists in the alarm reference data.
- For any record, exactly one of GO and ABORT is supported by the rules.

## Open question for Tarik
The mockups show "YOUR FINDING / PLAYER SELECTED" with a dropdown. HANDOFF does not describe it. Built as recorded-only (shown in the log, not scored). Say if it should do more.
