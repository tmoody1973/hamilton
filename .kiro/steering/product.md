---
inclusion: always
---
# HAMILTON: product

Apollo 11's computer survived overload in 1969. HAMILTON gives AI agent teams the same moves: run urgent work first, pause low-priority work without losing it, resume from saved progress, and raise plain-English alarms.

**The promise (never reword):**
"Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost."

- HAMILTON is a scheduler agents check in with, not a framework people rewrite their code into.
- It is an add-on to Kiro Crew, not a rival. Pitch: Crew makes extra work wait safely; HAMILTON decides what goes first, the way Apollo did.
- Do not pitch HAMILTON on queueing or restart survival alone. Crew already covers much of that (see `docs/crew-check.md`).
- Pieces: engine (`packages/hamilton`), MCP server, SimSup (failure injector), dashboard, App 1 (Mission Desk game and Referee), App 2 (Kiro agents demo), support-desk demo.
- Where `HANDOFF.md` and any other doc disagree, `HANDOFF.md` wins. Source of truth for behavior: `docs/brief.md`.
- Explain things to Tarik in plain English. He is not a full-time engineer.
- Never fake a result. If the 1969 software does not raise an alarm by itself, say so.
- The name honors Margaret Hamilton (1936–2026; died September 30, 2026), who led Apollo's on-board flight software team. Credit the Executive's design to J. Halcombe Laning. Never imply she, her family or her company endorse HAMILTON.
