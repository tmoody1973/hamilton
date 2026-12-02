// The Mission Desk's rules of play, as a reducer. No React, no clock: every action carries
// `at`, the seconds of play since the shift started, so a play-through can be replayed exactly.
import { evaluate, citationText, rulesInForce, secondsSinceSameCode } from "./rules.js";
import { CHECK_NAMES, type CheckName, type CheckResult, type Finding, type Shift, type Verdict } from "./types.js";

export interface FiledRecord {
  recordId: string;
  code: number;
  verdict: Verdict;
  finding: Finding | null;
  /** Seconds of play when it was filed. */
  filedAt: number;
  /** Seconds of play from arrival to filing. */
  decisionSeconds: number;
  supported: boolean;
  /** The verdict the rules supported. */
  expected: Verdict;
  ruleIds: string[];
  checksRun: CheckName[];
}

export interface Citation {
  recordId: string;
  text: string;
  at: number;
}

export type Phase = "intro" | "review" | "ended";
export type EndedBy = "complete" | "fuel" | "citations";

export interface DeskState {
  phase: Phase;
  endedBy: EndedBy | null;
  /** Seconds of play since the shift started. */
  now: number;
  fuel: number;
  index: number;
  /** `now` at the moment the current record arrived. */
  arrivedNow: number;
  selected: Verdict | null;
  finding: Finding | null;
  /** Check results the player has revealed for the current record. */
  revealed: Partial<Record<CheckName, CheckResult>>;
  rulebookOpen: boolean;
  filed: FiledRecord[];
  citations: Citation[];
  checksUsed: number;
  rulebookOpens: number;
}

export type Action =
  | { type: "START"; at: number }
  | { type: "TICK"; at: number }
  | { type: "CHECK"; name: CheckName; at: number }
  | { type: "OPEN_RULEBOOK"; at: number }
  | { type: "CLOSE_RULEBOOK"; at: number }
  | { type: "SELECT"; verdict: Verdict | null; at: number }
  | { type: "FINDING"; finding: Finding | null; at: number }
  | { type: "SIGN"; at: number };

export function initialState(shift: Shift): DeskState {
  return {
    phase: "intro",
    endedBy: null,
    now: 0,
    fuel: shift.fuelStart,
    index: 0,
    arrivedNow: 0,
    selected: null,
    finding: null,
    revealed: {},
    rulebookOpen: false,
    filed: [],
    citations: [],
    checksUsed: 0,
    rulebookOpens: 0,
  };
}

/** Descent clock in seconds: the record's authored arrival time plus play time since it arrived. */
export function clockSeconds(shift: Shift, s: DeskState): number {
  const r = shift.records[Math.min(s.index, shift.records.length - 1)]!;
  return r.arrivesAt + Math.max(0, s.now - s.arrivedNow);
}

function advanceTime(s: DeskState, at: number): DeskState {
  if (s.phase !== "review" || at <= s.now) return { ...s, now: Math.max(s.now, at) };
  const dt = at - s.now;
  const fuel = s.fuel - dt;
  if (fuel <= 0) return { ...s, now: at, fuel: 0, phase: "ended", endedBy: "fuel", rulebookOpen: false };
  return { ...s, now: at, fuel };
}

export function reduce(shift: Shift, prev: DeskState, action: Action): DeskState {
  if (prev.phase === "ended") return prev;
  if (action.type === "START") {
    if (prev.phase !== "intro") return prev;
    return { ...prev, phase: "review", now: action.at, arrivedNow: action.at };
  }
  if (prev.phase === "intro") return prev;

  let s = advanceTime(prev, action.at);
  if (s.phase === "ended") return s;

  const record = shift.records[s.index]!;

  switch (action.type) {
    case "TICK":
      return s;

    case "CHECK": {
      const result = record.checks[action.name];
      if (!result || s.revealed[action.name] || s.rulebookOpen) return s;
      const fuel = s.fuel - shift.checkCost;
      s = { ...s, revealed: { ...s.revealed, [action.name]: result }, checksUsed: s.checksUsed + 1, fuel: Math.max(0, fuel) };
      if (fuel <= 0) return { ...s, phase: "ended", endedBy: "fuel", rulebookOpen: false };
      return s;
    }

    case "OPEN_RULEBOOK":
      if (s.rulebookOpen) return s;
      return { ...s, rulebookOpen: true, rulebookOpens: s.rulebookOpens + 1 };

    case "CLOSE_RULEBOOK":
      return s.rulebookOpen ? { ...s, rulebookOpen: false } : s;

    case "SELECT":
      return s.rulebookOpen ? s : { ...s, selected: action.verdict };

    case "FINDING":
      return s.rulebookOpen ? s : { ...s, finding: action.finding };

    case "SIGN": {
      if (s.selected === null || s.rulebookOpen) return s;
      const ev = evaluate(shift, s.index);
      const verdict = s.selected;
      const supported = verdict === ev.supported;
      const filed: FiledRecord = {
        recordId: record.id,
        code: record.code,
        verdict,
        finding: s.finding,
        filedAt: s.now,
        decisionSeconds: s.now - s.arrivedNow,
        supported,
        expected: ev.supported,
        ruleIds: rulesInForce(shift, record).map((r) => r.id),
        checksRun: CHECK_NAMES.filter((c) => s.revealed[c]),
      };
      const citations = supported ? s.citations : [...s.citations, { recordId: record.id, text: citationText(verdict, ev), at: s.now }];
      const base: DeskState = { ...s, filed: [...s.filed, filed], citations, selected: null, finding: null, revealed: {}, rulebookOpen: false };
      if (citations.length >= shift.maxCitations) return { ...base, phase: "ended", endedBy: "citations" };
      if (s.index + 1 >= shift.records.length) return { ...base, phase: "ended", endedBy: "complete" };
      return { ...base, index: s.index + 1, arrivedNow: s.now };
    }
  }
}

export interface Summary {
  calls: number;
  supported: number;
  abortCalls: number;
  goCalls: number;
  citations: number;
  seconds: number;
  fuelLeft: number;
  checksUsed: number;
  rulebookOpens: number;
  endedBy: EndedBy | null;
}

export function summarize(s: DeskState): Summary {
  return {
    calls: s.filed.length,
    supported: s.filed.filter((f) => f.supported).length,
    goCalls: s.filed.filter((f) => f.verdict === "GO").length,
    abortCalls: s.filed.filter((f) => f.verdict === "ABORT").length,
    citations: s.citations.length,
    seconds: Math.round(s.now),
    fuelLeft: Math.max(0, Math.round(s.fuel)),
    checksUsed: s.checksUsed,
    rulebookOpens: s.rulebookOpens,
    endedBy: s.endedBy,
  };
}

/** Run a list of actions from the start. Used by tests and by replays. */
export function play(shift: Shift, actions: Action[]): DeskState {
  return actions.reduce((st, a) => reduce(shift, st, a), initialState(shift));
}

export { secondsSinceSameCode };
