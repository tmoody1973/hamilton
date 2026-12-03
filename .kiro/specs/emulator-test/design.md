# Design: emulator-test

- **Emulator:** webAGC's WebAssembly build of yaAGC, driven from Node by `harness.mjs`. Only the way the `.wasm` is read is changed (webAGC uses `fetch`, which Node cannot do for a local file). webAGC's own files are untouched and git-ignored.
- **Addresses:** from assembling `reference/apollo-11/Luminary099` with yaYUL on a copy (`build/`), never from memory. The source is not modified.
- **Reading state:** `getErasable()` is the AGC's whole erasable memory (2048 words). Job slots, alarm codes and restart count are just words in it.
- **Signals in:** `writeIo(channel, value)`. Key presses go to channel 015. Counter pulses go to `0x80 | counter` with an increment type; each pulse costs the CPU one cycle.
- **Honesty guard:** nothing writes to erasable memory, jumps the program, or writes an alarm code. The only inputs are key interrupts and counter pulses. The alarm is raised by the program's own `BAILOUT1`.

## Result
See `spikes/emulator-test/REPORT.md`. Pass on the test as written, with a different cause than 1969.
