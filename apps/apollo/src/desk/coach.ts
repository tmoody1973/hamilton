// The practice case and its coach. Pure, so the steps are tested without a browser.
import type { DeskState } from "./desk.js";
import type { Shift } from "./types.js";

/** Which part of the screen the coach points at. Matches data-coach="..." on the desk. */
export type CoachTarget = "dsky" | "record" | "evidence" | "checks" | "rules" | "verdict" | "sign" | null;

export interface CoachStep {
  id: string;
  target: CoachTarget;
  title: string;
  text: string;
  /** When set, the step ends when the player does this, not when they press Next. */
  doneWhen?: (s: DeskState) => boolean;
}

export const COACH_STEPS: readonly CoachStep[] = [
  {
    id: "read",
    target: "dsky",
    title: "The PROG light is on",
    text: "The yellow PROG light means the computer raised an alarm, but it does not say which. Read it the way the crew did: on the DSKY, press VERB, 0, 5, NOUN, 0, 9, then ENTR. (Keyboard: V 0 5 N 0 9 Enter.)",
    doneWhen: (s) => s.readout.stage === "shown" || s.filed.length > 0,
  },
  {
    id: "code",
    target: "record",
    title: "This is an alarm",
    text: "The DSKY now shows 01202, and so does this record. Under the code is its real 1969 name, and under that, what it means in plain words.",
  },
  {
    id: "steering",
    target: "evidence",
    title: "The most important clue",
    text: "Is the computer still steering the lander? Here it says STILL FLYING. The most important job survived the overload.",
  },
  {
    id: "check",
    target: "checks",
    title: "Ask for a second opinion",
    text: "Each check asks a team what they see. It costs 4 seconds of fuel. Press RADAR to try one.",
    doneWhen: (s) => Object.values(s.revealed).some(Boolean),
  },
  {
    id: "rules",
    target: "rules",
    title: "The rules make the call",
    text: "Steering is flying, no check disagrees, and this alarm fixed itself. Nothing in the rules says ABORT, so the call is GO.",
  },
  {
    id: "go",
    target: "verdict",
    title: "Pick your call",
    text: "Press GO.",
    doneWhen: (s) => s.selected === "GO" || s.filed.length > 0,
  },
  {
    id: "sign",
    target: "sign",
    title: "Make it official",
    text: "Press SIGN & FILE. Once a call is filed, it cannot be changed.",
    doneWhen: (s) => s.filed.length > 0,
  },
];

/** Index of the step the player is on: skips past any step whose action is already done. Returns COACH_STEPS.length when finished. */
export function coachIndex(requested: number, s: DeskState): number {
  let i = Math.max(0, requested);
  while (i < COACH_STEPS.length && COACH_STEPS[i]!.doneWhen?.(s)) i++;
  // Filing ends the practice wherever the player was.
  if (s.filed.length > 0) return COACH_STEPS.length;
  return i;
}

/** A hint when the player picked the other call during practice. */
export function coachHint(s: DeskState): string | null {
  return s.selected === "ABORT" && s.filed.length === 0
    ? "ABORT would stop the landing. Look at the rules again: nothing says ABORT here. Press GO instead."
    : null;
}

/** One record, the first 1202 of the shift, with the shift's standing rules and no bulletins. Not scored. */
export function practiceShift(shift: Shift): Shift {
  const first = shift.records.find((r) => r.code === 1202 && r.evidence.guidance === "FLYING" && r.checks.RADAR?.status === "AGREES");
  if (!first) throw new Error("The shift has no 1202 record that suits the practice case.");
  return {
    ...shift,
    id: `${shift.id}-practice`,
    title: "Practice",
    rules: shift.rules.filter((r) => r.effectiveAt === 0),
    bulletins: [],
    records: [{ ...first, id: "practice" }],
  };
}
