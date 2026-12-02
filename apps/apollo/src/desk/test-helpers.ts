import shift01 from "../../shifts/shift-01.json";
import { parseShift } from "./shift.js";
import type { CheckName, CheckResult, Guidance, Shift, ShiftRecord } from "./types.js";

export const SHIFT_01: Shift = parseShift(shift01);

const NAMES: Record<number, { name: string; setBy: string; mark: "" | "*" | "**" }> = {
  1202: { name: "EXECUTIVE OVERFLOW - NO CORE SETS", setBy: "EXEC", mark: "*" },
  1201: { name: "EXECUTIVE OVERFLOW - NO VAC AREAS", setBy: "EXEC", mark: "*" },
  1203: { name: "WAITLIST OVERFLOW - TOO MANY TASKS", setBy: "WAITLIST", mark: "*" },
  1204: { name: "WAITLIST, VARDELAY, FIXDELAY, OR LONGCALL", setBy: "WAITLIST ROUTINES", mark: "**" },
  1105: { name: "DOWNLINK TOO FAST", setBy: "T4RUPT", mark: "" },
  1107: { name: "PHASE TABLE FAILURE. ASSUME", setBy: "RESTART", mark: "" },
};

export const ok = (text = "ok"): CheckResult => ({ status: "AGREES", text });
export const bad = (text = "bad"): CheckResult => ({ status: "DISAGREES", text });

export function rec(
  id: string,
  code: number,
  arrivesAt: number,
  o: { guidance?: Guidance; checks?: Partial<Record<CheckName, CheckResult | null>> } = {},
): ShiftRecord {
  const n = NAMES[code]!;
  return {
    id,
    code,
    ...n,
    source: { file: "ASSEMBLY_AND_OPERATION_INFORMATION.agc", line: 967 },
    arrivesAt,
    evidence: { guidance: o.guidance ?? "FLYING" },
    checks: { RADAR: null, COMPUTER: null, CREW: null, ...o.checks },
    telemetry: { altitude: 1000, descent: -10, velocity: 100, radar: "TRACKING", guidanceLabel: "TRACKING" },
    radio: "Authored radio text.",
  };
}

export function shiftWith(records: ShiftRecord[], over: Partial<Shift> = {}): Shift {
  return { ...SHIFT_01, records, ...over };
}

export const CODES = Object.keys(NAMES).map(Number);
