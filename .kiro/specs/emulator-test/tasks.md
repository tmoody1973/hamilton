# Tasks: emulator-test
- [x] 1. Emulator running Luminary099 under Node; boots; raises 1107 itself on a cold start
- [x] 2. How to talk to it: keys (ch 015), counters (0x80 | addr), erasable read, step
- [x] 3. Job slots located from the source and confirmed live (8 sets, stride 12, priority at octal 167 + 12k)
- [x] 4. Time stealing on CDUT/CDUS, measured (600 -> 800 -> 1200 -> 2600 cycles at 0/13/50/80%)
- [x] 5. Get it busy: documented reproduction (none natural; maintainers discuss it), P63 (blocked: 0210 IMU), key-interrupt flood (works)
- [x] 6. Record slots before/at/after the real 1202 and the restart
- [x] 7. Report, GPL flagged, reproducible from `setup.sh`
- [ ] 8. (If Tarik says go) Referee page, license route chosen
- [ ] 9. (Stretch) make P63 really run
