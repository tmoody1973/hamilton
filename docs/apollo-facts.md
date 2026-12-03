# Apollo 11 facts for App 1

Use only these facts in the game, and check any new one against a source before adding it. Sources are at the bottom.

## The alarms (mission elapsed time, hours:minutes:seconds)

| Time | Event |
| --- | --- |
| 102:38:22 | First alarm: 1202. Eagle at about 33,500 ft, more than seven minutes from touchdown. |
| 102:38:48 | Armstrong: "Give us a reading on the 1202 program alarm." |
| 102:38:53 | Capcom Charlie Duke: "We're go on that alarm." |
| 102:39:02 | Second alarm: 1202. Go again. |
| 102:42:18 | Third alarm: 1201. Bales: same type, go. |
| 102:42:43 | Fourth alarm: 1202. |
| 102:42:58 | Fifth alarm: 1202. |
| 102:45:40 | Aldrin: "Contact light." Touchdown. |
| 102:45:58 | Armstrong: "Houston, Tranquility Base here. The Eagle has landed." |

Sources differ by a few seconds on the first alarm (102:38:22 alarm, 102:38:26 Armstrong's call). Total: four 1202s and one 1201.

## What the codes mean

- **1202:** executive overflow, no core sets. All seven job slots were full.
- **1201:** executive overflow, no VAC areas. All five larger scratch areas were full.
- Confirmed in the source: `Luminary099/EXECUTIVE.agc` lines 207-208 (`TC BAILOUT1 # NO CORE SETS AVAILABLE.` then `OCT 1202`) and lines 146-147 (`TC BAILOUT1` then `OCT 1201 # NO VAC AREAS.`). The alarm list is in `ASSEMBLY_AND_OPERATION_INFORMATION.agc`.

## Why it happened

- The rendezvous radar (for tracking the command module in case of an abort) was switched on as the checklist said. A power phasing mismatch made it send meaningless signals.
- Each signal stole computer time: about 13% (Don Eyles), up to 15% in other accounts. The landing software had about 8% to spare.
- Guidance jobs didn't finish before their next turn, new jobs kept being scheduled, and the slots filled up.

## What the software did

- Raised the alarm, restarted in a fraction of a second, and resumed important programs (guidance, engine steering, crew display) near where they had been, using restart tables.
- Did not restart the junk radar jobs.
- MIT had tested restarts heavily, so the ground team trusted the behavior.

## People

- **Steve Bales**, 26, guidance officer: made the GO call to flight director Gene Kranz.
- **Jack Garman**, 24, backroom support: had a handwritten list of every alarm code; told Bales the alarm was fine if it didn't keep recurring.
- **Richard Koos**, simulation supervisor: threw an unfamiliar alarm at the team on July 5, 1969; Bales aborted, wrongly, and the team drilled on alarms afterwards. SimSup is named after this role.
- **Margaret Hamilton**: led MIT's software engineering; her team built the restart and recovery software, and she designed the priority displays.
- **Hal Laning**: designed the Executive and its priority scheduling.

## Display values used in the game

- Program 63 (braking phase), Verb 16, Noun 68 on the DSKY at the first alarm; Aldrin later noted a 1202 appeared while Verb 16 Noun 68 was running.
- Altitude: 33,500 ft at the first alarm.

## Audio

Use NASA's archival Apollo 11 recordings (public domain). Credit the source in the README. Never generate voices of real people.

## Found in Test 2 (Dec 2, 2026), not yet reconciled with the table above
- `ERASABLE_ASSIGNMENTS.agc` reserves eight sets of 12 words for job core sets, and the Executive's search loop in `EXECUTIVE.agc` checks eight. A comment in the code still says "seven sets of eleven registers". This file says "seven job slots"; the emulator showed 8 of 8 in use at the 1202. Check before quoting a number on screen.
- Running Luminary 099 in an emulator, a flood of keyboard interrupts (each requests a `CHARIN` job) fills the slots and raises a real 1202. That is not the radar mechanism and says nothing about what filled the slots in 1969. See `spikes/emulator-test/REPORT.md`.

## Sources

- Peter Adler, "Apollo 11 Program Alarms," NASA Apollo Lunar Surface Journal: https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.1201-pa.html
- Don Eyles, "Tales from the Lunar Module Guidance Computer," 2004: https://klabs.org/history/apollo_11_alarms/eyles_2004/eyles_2004_z.htm
- Allan Klumpp vignettes, We Hack the Moon: https://wehackthemoon.com/sites/default/files/2019-03/Allan%20Klumpp%20Vignettes.pdf
- Discover, "Apollo 11's 1202 alarm explained" (alarm times): https://www.discovermagazine.com/the-sciences/apollo-11s-1202-alarm-explained
- Air & Space / Smithsonian, "Troubleshooting 101": https://www.smithsonianmag.com/air-space-magazine/troubleshooting-101-1201-actually-and-1202-too-111339271/
- Apollo 11 source code: https://github.com/chrislgarry/apollo-11
