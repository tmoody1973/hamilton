// Alarm reference: HAMILTON's version of the 1969 flight controller's cheat sheet.
// 1969 meanings are from reference/apollo-11/Luminary099/ASSEMBLY_AND_OPERATION_INFORMATION.agc
// lines 896-1022 ("ALARM CODES FOR LUMINARY"), checked Dec 2, 2026.

export type AlarmLevel = "noted" | "recovered" | "stopped";
export type AlarmStatus = "live" | "planned";

export interface AlarmReferenceRow {
  code: number;
  /** Four-digit display form, e.g. "1202". */
  display: string;
  meaning1969: string;
  meaningHamilton: string;
  level: AlarmLevel;
  whatToDo: string;
  status: AlarmStatus;
  /** Apollo source file and line for the code, where known. */
  source1969: string;
}

export const ALARM_REFERENCE: readonly AlarmReferenceRow[] = [
  {
    code: 1202,
    display: "1202",
    meaning1969: "Executive overflow, no core sets (job slots)",
    meaningHamilton: "Every agent is busy and more work arrived. If it is more important, routine work is paused to make room; if not, it waits",
    level: "recovered",
    whatToDo: "Nothing. Routine work is paused and saved, or the new task waits its turn. Nothing is lost.",
    status: "live",
    source1969: "EXECUTIVE.agc:207-208",
  },
  {
    code: 1107,
    display: "1107",
    meaning1969: "Phase table failure, assume erasable memory is suspect",
    meaningHamilton: "A save point can't be trusted",
    level: "recovered",
    whatToDo: "Nothing. The task restarts from the last good save point.",
    status: "live",
    source1969: "FRESH_START_AND_RESTART.agc:347-348",
  },
  {
    code: 1105,
    display: "1105",
    meaning1969: "Downlink too fast",
    meaningHamilton: "An agent hit a rate limit (\"too many requests\")",
    level: "noted",
    whatToDo: "Wait. HAMILTON holds that agent's new work.",
    status: "live",
    source1969: "ASSEMBLY_AND_OPERATION_INFORMATION.agc:962",
  },
  {
    code: 1203,
    display: "1203",
    meaning1969: "Waitlist overflow, too many tasks",
    meaningHamilton: "The backlog is far longer than normal",
    level: "recovered",
    whatToDo: "Check whether something is flooding the queue.",
    status: "planned",
    source1969: "ASSEMBLY_AND_OPERATION_INFORMATION.agc:968",
  },
  {
    code: 1204,
    display: "1204",
    meaning1969: "Waitlist, vardelay, fixdelay or longcall called with zero or negative delta-time",
    meaningHamilton: "A task arrived with garbled details",
    level: "stopped",
    whatToDo: "Fix the task's description. Only that task is affected.",
    status: "planned",
    source1969: "ASSEMBLY_AND_OPERATION_INFORMATION.agc:969",
  },
  {
    code: 1201,
    display: "1201",
    meaning1969: "Executive overflow, no VAC areas (scratch space)",
    meaningHamilton: "The machine has no memory for another agent",
    level: "recovered",
    whatToDo: "Close other apps or lower the agent count.",
    status: "planned",
    source1969: "EXECUTIVE.agc:146-147",
  },
  {
    code: 1210,
    display: "1210",
    meaning1969: "Two programs using device at same time",
    meaningHamilton: "Two agents tried to hold the same task",
    level: "recovered",
    whatToDo: "Nothing. One agent was sent elsewhere.",
    status: "planned",
    source1969: "ASSEMBLY_AND_OPERATION_INFORMATION.agc:974",
  },
  {
    code: 214,
    display: "0214",
    meaning1969: "Program using IMU when turned off",
    meaningHamilton: "An agent called a tool that is offline",
    level: "noted",
    whatToDo: "Restart the tool.",
    status: "planned",
    source1969: "ASSEMBLY_AND_OPERATION_INFORMATION.agc:916",
  },
];

export const LIVE_CODES: ReadonlySet<number> = new Set(
  ALARM_REFERENCE.filter((r) => r.status === "live").map((r) => r.code),
);

export function referenceFor(code: number): AlarmReferenceRow | undefined {
  return ALARM_REFERENCE.find((r) => r.code === code);
}
