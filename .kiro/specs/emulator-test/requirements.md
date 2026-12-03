# Requirements: emulator-test (Test 2)

A one-day, throwaway investigation in `spikes/emulator-test/`. Nothing here ships. Source: HANDOFF.md section 5.

## The question
Can the actual, unmodified Apollo 11 lunar module program (Luminary 099) run in an emulator, be overloaded the way the radar overloaded it in 1969, and raise a real 1202 by itself, with the job slots readable?

## Requirements (EARS)
1. THE spike SHALL run the unmodified Luminary 099 binary in an emulator and show it is alive (display responds or the clock runs). GPL emulator code stays inside `spikes/`, is not copied into the product, and its license is flagged to Tarik.
2. THE spike SHALL find how to press keys, read the display and lamps, read memory and send signals into the emulator.
3. THE spike SHALL locate the seven job slots ("core sets") and where the alarm code is stored, from `reference/apollo-11/Luminary099/` and not by assuming addresses.
4. THE spike SHALL find how the emulator accepts the radar's counter signals and send them at a rate that steals about 13% of computer time.
5. THE spike SHALL find a way to get the software busy enough that stolen time overflows the job slots, trying in the order: documented reproductions, starting the landing program with simple fake inputs, other busy states. It stops at the first that works.
6. IF a 1202 appears, THE spike SHALL log the job slots before and after, and the restart.
7. NO result SHALL be faked. If the unmodified program does not raise 1202 by itself, the report says so. Anything not checked is marked unverified.

## Scoring (from HANDOFF)
Pass: the unmodified program raises 1202 after time is stolen and the slots can be read. Partial: slots can be read and time stolen but the software cannot be made busy enough in a day (say what it would take). Fail: the emulator will not run the program or memory cannot be read.

## Time box
One working day. If stuck at the end of it, stop and report.
