---
inclusion: fileMatch
fileMatchPattern: "packages/**/alarm*"
---
# Plain-English alarms

Every alarm is one short sentence that a non-engineer understands. It says what HAMILTON did and whether it is safe to keep going.

Example: "Backlog 3x normal. 22 low-priority tasks paused. Security fix in progress."

An alarm has four parts: a code, the sentence, a level (`noted`, `recovered` or `stopped`), and what the person should do.
- noted: a light came on, work carries on.
- recovered: HAMILTON reshuffled or restarted work and the important jobs kept going.
- stopped: work has halted and needs a person.

Never raise a code the alarm reference marks "planned".
