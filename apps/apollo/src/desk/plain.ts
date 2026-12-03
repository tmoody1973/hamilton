// Plain-English words for a first-time player (about 14 years old). Pure, so it is tested.
// The real 1969 names stay on screen. These lines sit under them and never replace them.
// Meanings are paraphrases of the 1969 alarm list (ASSEMBLY_AND_OPERATION_INFORMATION.agc lines 962-969).
import { rulesInForce } from "./rules.js";
import type { AlarmLevel, RuleDef, RuleKind, Shift, ShiftRecord } from "./types.js";

/** What each alarm means, in everyday words. */
export const PLAIN_ALARM: Record<number, string> = {
  1202: "The computer has too many jobs at once and no free job slot. It drops the least important jobs, restarts in a split second, and keeps steering.",
  1201: "The computer ran out of scratch space for a new job. Same fix: it drops small jobs, restarts, and keeps steering.",
  1203: "Too many timed chores are waiting at once. The computer restarts and keeps the important ones going.",
  1204: "A chore was scheduled for zero seconds from now, or for a time in the past. That is a real mistake in the program, so it is serious.",
  1105: "Data is being sent down to Earth too fast. It is a warning light. The work carries on.",
  1107: "The computer's notes about where each job was may be damaged, so it does not trust them.",
};

export const PLAIN_LEVEL: Record<AlarmLevel, string> = {
  noted: "Warning light only. Work carries on.",
  recovered: "The computer fixed it by itself and kept going.",
  stopped: "Work has stopped. A person has to step in.",
};

/** Who raised the alarm, from the "set by" column of the 1969 list. */
export const PLAIN_SET_BY: Record<string, string> = {
  EXEC: "the Executive, the part that hands out job slots",
  WAITLIST: "the Waitlist, the part that runs short chores on a timer",
  "WAITLIST ROUTINES": "the Waitlist, the part that runs short chores on a timer",
  RESTART: "the restart routine",
  T4RUPT: "a routine that runs about every half second (every 480 ms)",
};

export const PLAIN_MARK: Record<"" | "*" | "**", string> = {
  "": "no mark: not an abort alarm",
  "*": "* means the software restarts itself",
  "**": "** means a more serious abort",
};

export const PLAIN_CHECK: Record<string, string> = {
  RADAR: "Ask the radar team",
  COMPUTER: "Ask the computer team",
  CREW: "Ask the crew",
};

export interface QuickRule {
  id: string;
  kind: RuleKind;
  /** Short, everyday wording of the rule. */
  text: string;
}

const QUICK: Record<RuleKind, string> = {
  guidance: "Steering is LOST? Call ABORT.",
  stopped: "Alarm level is \"stopped\"? Call ABORT.",
  checks: "Any check says DISAGREES? Do not call GO. A check you skip still counts, so run the ones you can.",
  continuity: "Same alarm again within 20 seconds of the last one? You will have to re-enter the program first.",
};

/** The rules in force for this record, in plain words, in the order they apply. The last line of the panel is "Otherwise: GO". */
export function quickRules(shift: Shift, record: ShiftRecord): QuickRule[] {
  return rulesInForce(shift, record).map((r: RuleDef) => ({ id: r.id, kind: r.kind, text: QUICK[r.kind] }));
}

/** The four steps, in everyday verbs. */
export const STEPS = "READ THE ALARM → CHECK THE RULES → PICK GO OR ABORT → SIGN";
