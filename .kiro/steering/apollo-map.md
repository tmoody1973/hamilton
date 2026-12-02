---
inclusion: fileMatch
fileMatchPattern: "packages/hamilton/**"
---
# Apollo map: where each HAMILTON rule comes from

All files are in `reference/apollo-11/Luminary099/`. Every line below was opened and checked. When code copies one of these rules, add a comment naming the Apollo file.

| HAMILTON behavior | Apollo file and routine | The rule in one sentence |
| --- | --- | --- |
| Priority jobs | `EXECUTIVE.agc`: `NOVAC` (line 37), `FINDVAC` (52), `CORFOUND` (167), `SPECTEST` (180) | A new job takes a free slot, and the highest-priority active job runs next. |
| Changing priority | `EXECUTIVE.agc`: `PRIOCHNG` (107) | A running job's priority can be changed while it executes. |
| Pausing a job | `EXECUTIVE.agc`: `CHANG1` (72), `JOBSLEEP` (90), `JOBWAKE` (97) | A job can be suspended so a higher-priority job runs, then woken later. |
| Overload alarm 1202 | `EXECUTIVE.agc` lines 207-208 (`BAILOUT1`, `OCT 1202`) | No free job slot ("core set") raises alarm 1202. |
| Overload alarm 1201 | `EXECUTIVE.agc` lines 146-147 (`BAILOUT1`, `OCT 1201`) | No free scratch area ("VAC area") raises alarm 1201. |
| Alarm and bailout | `ALARM_AND_ABORT.agc`: `ALARM` (50), `BAILOUT1` (189) | An alarm records its code and lets work carry on; bailout restarts the software. |
| Restart | `FRESH_START_AND_RESTART.agc`: `GOPROG` (206), `GOPROG3` (290) | After a restart, programs are restarted from the phase table. |
| Save points | `PHASE_TABLE_MAINTENANCE.agc`: `PHASCHNG` (comment at 84-86); `RESTART_TABLES.agc` (28-40) | Programs record their phase, and a restart resumes each at its recorded phase. |
| Untrusted save point, alarm 1107 | `FRESH_START_AND_RESTART.agc`: `PTBAD` lines 347-348 | If phase tables disagree, raise 1107 and do not trust them. |
| Alarm code list | `ASSEMBLY_AND_OPERATION_INFORMATION.agc` lines 896-1022 | The 1969 meaning and type of every alarm code. `*` means abort with software restart. |

Only cite files and lines you have opened. Scheduled work (WAITLIST.agc) has not been mapped yet; open it before adding a row.
