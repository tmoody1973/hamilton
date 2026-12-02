import { levelOf } from "./alarms.js";
import { CHECK_NAMES, type RuleDef, type Shift, type ShiftRecord, type Verdict } from "./types.js";

/** Rules and bulletins that were in force when this record arrived. A later bulletin never applies. */
export function rulesInForce(shift: Shift, record: ShiftRecord): RuleDef[] {
  return [...shift.rules, ...shift.bulletins].filter((r) => r.effectiveAt <= record.arrivesAt);
}

export interface Evaluation {
  /** Rules that stop GO from being supported. */
  blockers: RuleDef[];
  goSupported: boolean;
  abortSupported: boolean;
  /** The verdict the rules support. Exactly one is supported. */
  supported: Verdict;
  /** True when a continuity bulletin in force calls for program re-entry. */
  needsReentry: boolean;
}

/** Seconds between this record and the previous arrival of the same code in the shift. null for the first. */
export function secondsSinceSameCode(shift: Shift, index: number): number | null {
  const r = shift.records[index]!;
  for (let i = index - 1; i >= 0; i--) {
    if (shift.records[i]!.code === r.code) return r.arrivesAt - shift.records[i]!.arrivesAt;
  }
  return null;
}

export function evaluate(shift: Shift, index: number): Evaluation {
  const record = shift.records[index]!;
  const inForce = rulesInForce(shift, record);
  const blockers: RuleDef[] = [];
  for (const rule of inForce) {
    if (rule.kind === "guidance" && record.evidence.guidance === "LOST") blockers.push(rule);
    if (rule.kind === "stopped" && levelOf(record.code) === "stopped") blockers.push(rule);
    // Every available check counts, whether or not the player pressed it.
    if (rule.kind === "checks" && CHECK_NAMES.some((c) => record.checks[c]?.status === "DISAGREES")) blockers.push(rule);
  }
  const gap = secondsSinceSameCode(shift, index);
  const continuity = inForce.find((r) => r.kind === "continuity");
  const needsReentry = !!continuity && gap !== null && gap <= 20;
  const goSupported = blockers.length === 0;
  return { blockers, goSupported, abortSupported: !goSupported, supported: goSupported ? "GO" : "ABORT", needsReentry };
}

/** Plain-English reason for a citation. */
export function citationText(verdict: Verdict, ev: Evaluation): string {
  if (verdict === "GO") {
    return `Filed GO, but ${ev.blockers.map((b) => b.title).join(" and ")} called for ABORT.`;
  }
  return "Filed ABORT, but no rule in force called for stopping.";
}
