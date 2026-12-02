export type Verdict = "GO" | "ABORT";
export type CheckName = "RADAR" | "COMPUTER" | "CREW";
export const CHECK_NAMES: readonly CheckName[] = ["RADAR", "COMPUTER", "CREW"];
export type Guidance = "FLYING" | "LOST";
export type Finding = "CONSISTENT" | "INCONSISTENT" | "UNSURE";
export const FINDINGS: readonly Finding[] = ["CONSISTENT", "INCONSISTENT", "UNSURE"];

/** Authored. The result a check shows when pressed. */
export interface CheckResult {
  status: "AGREES" | "DISAGREES";
  text: string;
}

export interface Telemetry {
  altitude: number;
  descent: number;
  velocity: number;
  radar: string;
  /** Shown in the GUIDANCE box at the top. Authored, illustrative. */
  guidanceLabel: string;
}

export interface ShiftRecord {
  id: string;
  /** A real Luminary 099 alarm code, for example 1202. */
  code: number;
  /** The 1969 name, as written in the alarm list. */
  name: string;
  /** The "set by" column of the alarm list. */
  setBy: string;
  /** The marker column of the alarm list: "", "*" or "**". */
  mark: "" | "*" | "**";
  /** The file and line in reference/apollo-11/Luminary099 where the alarm list entry is. */
  source: { file: string; line: number };
  /** Authored. Descent clock time in seconds when this record arrives. */
  arrivesAt: number;
  evidence: { guidance: Guidance };
  checks: Record<CheckName, CheckResult | null>;
  telemetry: Telemetry;
  /** Authored radio text, shown as a caption. */
  radio: string;
}

export type RuleKind = "guidance" | "stopped" | "checks" | "continuity";

export interface RuleDef {
  id: string;
  title: string;
  kind: RuleKind;
  /** Descent clock seconds. A record is covered when it arrives at or after this time. */
  effectiveAt: number;
  /** Authored text shown in the rulebook. */
  text: string;
  /** Optional layout for the rulebook's bulletins tab. */
  lead?: string;
  box?: string[];
  tail?: string;
}

export interface Shift {
  id: string;
  title: string;
  /** The commit of reference/apollo-11 that the citations were checked against. */
  apolloCommit: string;
  fuelStart: number;
  checkCost: number;
  bingo: [number, number];
  maxCitations: number;
  restartWindow: number;
  /** The six alarm codes the rulebook defines. */
  rulebookCodes: number[];
  rules: RuleDef[];
  bulletins: RuleDef[];
  records: ShiftRecord[];
}

export type AlarmLevel = "noted" | "recovered" | "stopped";
