# Test 2 report: a real 1202 from the real 1969 code

Run Dec 2, 2026. Throwaway spike; nothing here ships. Rebuild everything with `./setup.sh`. The run is deterministic: a fresh clone and build gives a byte-identical recording (`recording-1202.json`).

## 1. The answer

**Pass on the test as written, with a different cause than 1969.** The unmodified Luminary 099 program, running in an emulator, raised a real 1202 on its own with all eight job slots readable and full. It did not come from the radar's stolen time. Stolen time alone never overflowed it.

## 2. What was done

- **Emulator runs the real program.** webAGC (yaAGC compiled to WebAssembly, GPL-2.0-or-later) boots `Luminary099.bin`. I drove it from Node. By itself, the program raised alarm **1107** on a cold start with blank memory and restarted: the same alarm HAMILTON models, raised by the real software.
- **The ROM is the 1969 program, almost exactly.** I assembled `reference/apollo-11` with Virtual AGC's own assembler (yaYUL) and compared: 36,860 of 36,864 words are identical. The 4 that differ are 2 instructions plus their 2 bank checksum words (details in section 3).
- **Job slots, from the source and confirmed live.** `ERASABLE_ASSIGNMENTS.agc` reserves **eight** sets of 12 words starting at octal 154 (`MPAC` … `PRIORITY` at 167, stride 12), and the Executive's search loop (`EXECUTIVE.agc` lines 155-208) checks **eight** sets. A free set holds −0 in its priority word; all eight read −0 on an idle machine. `NEWJOB` is at octal 67, the alarm codes at `FAILREG` (octal 375). Every address came from assembling the source, none from memory.
- **Stealing time works.** Radar counter pulses go in as `writeIo(0x80 | counter, type)` on `CDUT` (octal 35) and `CDUS` (octal 36), the radar CDU counters in the source. Each pulse costs the CPU one memory cycle (`agc_engine.c`: "Return immediately if an unprogrammed counter-increment was performed"). Measured: the cold-start restart took ~600 cycles with no pulses, 800 at 13%, 1,200 at 50%, 2,600 at 80%.
- **Control: stolen time alone does nothing.** At up to 98% of cycles, on an idle machine or with the clock display running, at most 1 of 8 slots was ever in use over 20 simulated seconds. This confirms the handoff's prediction.
- **What does overflow it: a flood of key interrupts.** Source: every keypress interrupt (`KEYRUPT1`) requests a `CHARIN` job with `NOVAC`, the same allocator that raises 1202. Sending a key interrupt every 300 cycles or faster fills the slots (1, 2, 3, 5, 6, 7, 8 as presses arrive) and the real `BAILOUT1` writes **1202** into `FAILREG`. At 400 cycles, only 2 of 8 slots fill and nothing happens. Adding 13% stolen time makes it happen a few presses sooner.
- **Recorded**: slots before, at the alarm, and after the software's own restart. At the alarm: seven `CHARIN` jobs plus the working set, all priority octal 30110. After the restart: all eight free, `NEWJOB` −0, `FAILREG` still holding 1107 and 1202. (`recording-1202.json`)

## 3. What was not checked, and what to be careful about

- **This is not the 1969 mechanism.** The Apollo 11 overload was guidance work (SERVICER) stacking up while the radar stole ~13% of the time. I could not reproduce that: P63 needs an IMU, alignment and a state vector. `V37 E 63 E` is accepted (MODREG becomes 63) but the real software then raises **0210, "IMU not operating"** and parks the job. Getting P63 to really run is a bigger job (see decisions).
- **No mix of priorities in the slots.** At the 1202 all the jobs are the same keyboard job at the same priority. So this recording cannot show "the old software kept the important jobs and dropped the junk", and it gives HAMILTON nothing to match its victim choice against. With the clock monitor running, nothing important was in a slot to keep (the display request is not a job slot), and after the restart the display is blank (VERB and NOUN back to 0).
- **ROM versus source: 4 words differ, cause unresolved.** Both differing instructions sit on lines that start with a relative label (`+2 INDEX QRNDXER` and `+3 TC INTPRET`). The emulator ROM has what looks right (`INDEX 66`, and `QRNDXER EQUALS ITEMP6` is octal 66, so INDEX 66 is correct); the assembler output at those words does not. My best guess is a yaYUL version difference. Two checksum words differ as a result. **Unverified.** Say "matches the 1969 source except for two instructions our assembler may have misread", not "identical".
- **The source repo's `MAIN.agc` has two include names that do not match its files** (`LAMBERT_AIMPOINT_GUIDANCE.agc`, `TRIM_GIMBAL_CNTROL_SYSTEM.agc`). Fixed only in the build copy. `reference/apollo-11` is untouched.
- **Run in Node, not yet in a browser.** It is the same WebAssembly, but the browser path was not tried.
- **The history question stays open.** Nothing here shows what filled the slots on July 20, 1969. Do not use this to pick between the two accounts in `docs/brief.md`.
- **Slot count.** `docs/apollo-facts.md` says "seven job slots". The source reserves eight sets of 12 words and the search loop checks eight; a comment in the code still says "SEVEN SETS OF ELEVEN REGISTERS". I read 8 of 8 in use at the alarm. I left the facts file's text alone and added a note.

## 4. Decisions for Tarik

1. **License.** webAGC and yaAGC are GPL-2.0-or-later; this repo is MIT. Shipping the emulator inside the Referee page would make that page GPL. Choices: (a) load the emulator from a separate repo or site with its source offered, and link to it; (b) make the Referee app GPL; (c) skip the live emulator and ship only the recording. I recommend (a) or (c). Nothing from the emulator is committed here: `setup.sh` clones it into git-ignored folders.
2. **What the Referee may claim.** Safe: "the real Apollo 11 lunar module software, running in an emulator, raises a real 1202 when jobs arrive faster than it can finish them, and restarts itself." Not safe: that the radar caused it in this demo, that HAMILTON "matches" Apollo's decisions (HAMILTON pauses low-priority work on purpose, and Apollo's slots here all held the same priority), or that the emulator is the 1969 ROM word for word.
3. **Build the Referee on this, or push for the real landing?** On this: a page that floods the emulator, shows the eight slots filling with `CHARIN` jobs, the real 1202, and the restart, beside HAMILTON handling the same shape of overload. That is honest and can ship. Making P63 run for real (so the slots hold guidance, throttle, display and radar jobs at different priorities) needs IMU inputs, alignment and a state vector via uplink or keystrokes. I could not estimate it in the time box and it may not be possible. I recommend building the first and treating P63 as a stretch.
4. **Wording.** Per HANDOFF section 6, a Test 2 pass means "App 1 includes the Referee". I suggest the video says "the real Apollo 11 software, in an emulator", not "the real landing".

## Files

`harness.mjs` (boots the emulator under Node) · `slots.mjs` (reads the eight job slots) · `steal.mjs` (counter pulses) · `storm.mjs` (key flood, with threshold sweep) · `steal-only.mjs` (control) · `record-1202.mjs` (the recorder; `node record-1202.mjs monitor` for variant B) · `variant-b.mjs` · `probe-p63.mjs` · `recording-1202.json`, `recording-1202-monitor.json` · `setup.sh`.
