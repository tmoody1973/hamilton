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

## Step 4: easy for a first-time player (Dec 3, 2026)

Tarik could not tell how to play. Target reader: a 14-year-old who has never heard of the Apollo computer.

1. BEFORE the shift THE SYSTEM SHALL offer four short cards explaining how the Apollo computer handled overload (job slots, importance, the 1202 overload and restart, and what GO and ABORT mean), each with one picture and at most three sentences. A player SHALL be able to skip them.
2. AFTER the cards THE SYSTEM SHALL run one practice case with no fuel drain, where a coach points at one thing at a time (the alarm code, the steering clue, a check, the quick rules, GO, SIGN & FILE). The coach SHALL move on when the player does the thing, not only when they press Next. A practice case SHALL NOT count toward the shift's score.
3. EVERY alarm record SHALL keep its real 1969 code, name, set-by and source line, and SHALL add a plain-English line saying what it means and what level it is.
4. THE quick rules SHALL always be visible during review, listing exactly the rules in force for that record, in plain words, and ending "Otherwise: GO". They SHALL never disagree with the scoring rules.
5. GO, ABORT and SIGN & FILE SHALL be visible without scrolling on a 1440 x 900 screen.
6. Jargon on the main screen SHALL be replaced or explained: "propellant" becomes fuel, "bingo marks" becomes low-fuel marks, the four steps use everyday verbs.
7. THE SYSTEM SHALL have an About page (`#/about`) explaining what HAMILTON is and who Margaret Hamilton was: she led the team that wrote Apollo's on-board flight software, she coined the term "software engineering", her team's error detection and recovery is why the Apollo 11 landing survived its 1202 alarms, and she died on September 30, 2026. It SHALL use only images whose license allows it, each with its credit and license shown, and SHALL cite Wikipedia. Every fact SHALL come from a cited source.
8. All of the above SHALL pass the axe audit with no violations at desktop and at 390 px, and SHALL be playable with the keyboard only.

## Step 5: the DSKY (Dec 3, 2026)

9. WHEN an alarm record arrives THE SYSTEM SHALL light the DSKY's PROG lamp and cover the record, as the 1969 software lit the program alarm light without displaying the code (`ALARM_AND_ABORT.agc` line 48).
10. WHEN the player keys VERB 0 5, NOUN 0 9, ENTR (verb 05: display three numbers, line 170; noun 09: alarm codes, line 295) THE SYSTEM SHALL show the code in register 1 and uncover the record. A wrong entry SHALL light OPR ERR. RSET SHALL turn the PROG lamp off.
11. GO and ABORT SHALL stay disabled until the alarm is read. A completed program re-entry SHALL count as reading it.
12. The DSKY SHALL be the only keypad on the page, usable by mouse and keyboard (V, N, digits, Enter, Backspace, R), with the real key and lamp layout, drawn from scratch (no yaDSKY code or art, which is GPL).
