// The rulebook's alarm definitions come from the engine's exported alarm reference.
// One list, used by the dashboard and by this game. Do not copy it.
import { ALARM_REFERENCE, type AlarmReferenceRow } from "hamilton/alarm-reference";
import type { AlarmLevel } from "./types.js";

export function referenceRow(code: number): AlarmReferenceRow | undefined {
  return ALARM_REFERENCE.find((r) => r.code === code);
}

export function levelOf(code: number): AlarmLevel {
  const r = referenceRow(code);
  if (!r) throw new Error(`Alarm ${code} is not in the alarm reference`);
  return r.level;
}

export function rulebookDefinitions(codes: number[]): AlarmReferenceRow[] {
  return codes.map((c) => {
    const r = referenceRow(c);
    if (!r) throw new Error(`Alarm ${c} is not in the alarm reference`);
    return r;
  });
}

/** Five-digit display, as in the 1969 list: 01202. */
export const fiveDigits = (code: number): string => String(code).padStart(5, "0");
