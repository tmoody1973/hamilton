> **Superseded on Dec 3, 2026 by [`docs/video/script.md`](video/script.md).** This plan was written before the build and says things that turned out untrue (for example, the Referee plays recordings and does not run the software live). Kept for the record.

# Video plan (under 3 minutes)

One story: a person makes the 1969 call by hand, then today's AI agents get the same call made for them, then the real 1969 code checks the work. This plan assumes both tests in HANDOFF.md passed. Fallbacks are at the end.

## Scene list

| Time | On screen | Voice-over |
| --- | --- | --- |
| 0:00-0:10 | Black screen. NASA audio: "Program alarm... it's a 1202." Title: HAMILTON | None |
| 0:10-0:32 | The Mission Desk. Alarm record 01202 lands. Fuel counts down. The rulebook opens and covers the evidence. GO is selected. SIGN & FILE is pressed | "July 1969. An alarm the crew has never seen, and seconds to decide. This is the Mission Desk. You make the call, with a rulebook, while the fuel runs down." |
| 0:32-0:42 | End-of-shift screen: calls made, time taken, "Now watch HAMILTON do it" | "One person, one alarm at a time. Today's AI agents hit this moment all day, and nobody is at the desk." |
| 0:42-0:55 | Kiro agents on the left, HAMILTON's board on the right. Click "Flood"; 30 tasks land | "Three Kiro agents, all busy. SimSup, our troublemaker, floods them with work." |
| 0:55-1:15 | Click "Urgent." Board shows "No free agent." Agent C's task becomes "paused, saved." C starts the fix. The alarm appears with its code and level | "An urgent security fix arrives and nobody's free. HAMILTON makes the call: keep the critical job, set the routine one aside, saved." |
| 1:15-1:33 | SimSup crashes C; its card fades to a ghost. A new session asks "where was I?" and continues. Tests go green | "Now SimSup kills that agent. A new one starts with no memory, asks where it left off, and finishes the fix." |
| 1:33-1:42 | Same run with HAMILTON off. The fix sits 43rd in line. Caption: "Same script, recorded separately" | "Without HAMILTON, the fix is still waiting and the agent started over." |
| 1:42-2:02 | The Referee. The 1969 display shows a real 1202; the job slots clear and refill; the scoreboard shows the matches | "Is that really what Apollo did? This is the actual software that landed Apollo 11, running now. Same overload, same decisions. We checked." |
| 2:02-2:15 | The support-desk simulation. The refund log shows one refund with HAMILTON, two without. Caption: "Simulation: scripted agents" | "Same HAMILTON, different team. A support agent issues a refund and crashes. The next one doesn't refund twice." |
| 2:15-2:38 | Quick cuts: a Kiro spec, the steering file with the promise, a hook firing, property tests passing, the SimSup report, HAMILTON in Crew | "Built entirely in Kiro. Every rule started as a spec. Eight promises tested thousands of ways. It installs into Kiro Crew as an app." |
| 2:38-2:52 | The install line and the repo link | "Apollo 11's computer survived overload in 1969. HAMILTON gives your agents the same moves." |

If the support-desk scene is not ready, give its 13 seconds to the under-the-hood section.

## How to record

1. Write the voice-over first and read it aloud with a timer. Cut words until it fits.
2. Record each scene separately.
3. Record the screen at 1080p with the browser zoomed in, so text is readable on a phone.
4. Use real Kiro agents for the agent scenes. Speed the footage up two to four times, with a small clock in the corner.
5. SimSup triggers the crash when Agent C saves "tests written," so every take crashes at the same point.
6. Do three or four takes of the agent scenes and keep the clearest.
7. Record the "HAMILTON off" run on its own and label it.
8. Record the voice last, over the finished cut.
9. Add captions.

## Rules

- Under three minutes. Judges may stop at 3:00.
- Public on YouTube.
- Shows the project running.
- NASA archival audio only (public domain). No other music, logos or footage without rights.
- On the Mission Desk scenes, keep the "authored scenario" label visible. It is a training shift, not footage of the real landing.
- Never claim more than the screen shows. The Referee match covers the Apollo 11 overload only; say so in a caption.

## Fallbacks

- **Test 2 failed:** drop the Referee scene and give its 20 seconds to the Mission Desk and the under-the-hood section. The Mission Desk carries the 1969 side, and the pitch says "inspired by the software that landed Apollo 11."
- **The Mission Desk isn't ready:** open on the Referee instead (or, if that failed too, on the agents scene) and never show a half-working game.
- **Test 1 failed:** the "save and switch" scene shows HAMILTON keeping the fix first in line as agents finish, and the crash-and-resume scene gets the extra seconds.
