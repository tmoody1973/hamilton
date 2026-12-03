// The Mission Desk's rules of play, as a reducer. No React, no clock: every action carries
// `at`, the seconds of play since the shift started, so a play-through can be replayed exactly.
import { evaluate, citationText, rulesInForce, secondsSinceSameCode } from "./rules.js";
import { initialKeypad, pressKey, type Key, type KeypadState } from "./keypad.js";
import { initialReadout, pressReadout, type ReadoutState } from "./readout.js";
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

export interface Restart {
  recordId: string;
  /** Seconds of play by which the program must be re-entered. */
  deadline: number;
  keypad: KeypadState;
  /** True once the window has passed. One citation was issued. */
  late: boolean;
}

export interface Reentry {
  recordId: string;
  /** Seconds from the record's arrival to ACCEPTED. */
  seconds: number;
  late: boolean;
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
  /** Set while a restart is in progress: GO, ABORT and SIGN & FILE are disabled. */
  restart: Restart | null;
  reentries: Reentry[];
  /** The DSKY alarm readout for the current record (VERB 05 NOUN 09 ENTR). The screen covers the record until it is shown. */
  readout: ReadoutState;
}

export type Action =
  | { type: "START"; at: number }
  | { type: "TICK"; at: number }
  | { type: "CHECK"; name: CheckName; at: number }
  | { type: "OPEN_RULEBOOK"; at: number }
  | { type: "CLOSE_RULEBOOK"; at: number }
  | { type: "SELECT"; verdict: Verdict | null; at: number }
  | { type: "FINDING"; finding: Finding | null; at: number }
  | { type: "KEY"; key: Key; at: number }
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
    restart: null,
    reentries: [],
    readout: initialReadout(),
  };
}

/** A record has just arrived. If a continuity bulletin in force calls for it, start the restart. */
function arrive(shift: Shift, s: DeskState): DeskState {
  const record = shift.records[s.index]!;
  s = { ...s, readout: initialReadout() };
  if (!evaluate(shift, s.index).needsReentry) return { ...s, restart: null };
  return { ...s, restart: { recordId: record.id, deadline: s.now + shift.restartWindow, keypad: initialKeypad(), late: false } };
}

/** If the restart window has passed, issue the one citation for it. */
function missDeadline(shift: Shift, s: DeskState): DeskState {
  const r = s.restart;
  if (!r || r.late || s.now <= r.deadline) return s;
  const citations = [...s.citations, { recordId: r.recordId, text: `Program re-entry was not completed within ${shift.restartWindow} seconds.`, at: r.deadline }];
  const next: DeskState = { ...s, citations, restart: { ...r, late: true } };
  return citations.length >= shift.maxCitations ? { ...next, phase: "ended", endedBy: "citations", rulebookOpen: false } : next;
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
    return arrive(shift, { ...prev, phase: "review", now: action.at, arrivedNow: action.at });
  }
  if (prev.phase === "intro") return prev;

  let s = advanceTime(prev, action.at);
  if (s.phase === "ended") return s;
  s = missDeadline(shift, s);
  if (s.phase === "ended") return s;

  const record = shift.records[s.index]!;

  switch (action.type) {
    case "TICK":
      return s;

    case "KEY": {
      if (!s.restart) return { ...s, readout: pressReadout(s.readout, action.key) };
      const keypad = pressKey(s.restart.keypad, action.key);
      if (keypad.stage !== "accepted") return { ...s, restart: { ...s.restart, keypad } };
      const seconds = s.now - s.arrivedNow;
      // The restart screen already showed the alarm code, so the readout counts as done.
      return { ...s, restart: null, readout: { ...s.readout, stage: "shown", error: false }, reentries: [...s.reentries, { recordId: s.restart.recordId, seconds, late: s.restart.late }] };
    }

    case "CHECK": {
      if (s.restart) return s;
      const result = record.checks[action.name];
      if (!result || s.revealed[action.name] || s.rulebookOpen) return s;
      const fuel = s.fuel - shift.checkCost;
      s = { ...s, revealed: { ...s.revealed, [action.name]: result }, checksUsed: s.checksUsed + 1, fuel: Math.max(0, fuel) };
      if (fuel <= 0) return { ...s, phase: "ended", endedBy: "fuel", rulebookOpen: false };
      return s;
    }

    case "OPEN_RULEBOOK":
      if (s.rulebookOpen || s.restart) return s;
      return { ...s, rulebookOpen: true, rulebookOpens: s.rulebookOpens + 1 };

    case "CLOSE_RULEBOOK":
      return s.rulebookOpen ? { ...s, rulebookOpen: false } : s;

    case "SELECT":
      return s.rulebookOpen || s.restart ? s : { ...s, selected: action.verdict };

    case "FINDING":
      return s.rulebookOpen || s.restart ? s : { ...s, finding: action.finding };

    case "SIGN": {
      if (s.selected === null || s.rulebookOpen || s.restart) return s;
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
      return arrive(shift, { ...base, index: s.index + 1, arrivedNow: s.now });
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
  reentries: number;
  reentriesLate: number;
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
    reentries: s.reentries.length,
    reentriesLate: s.reentries.filter((r) => r.late).length + (s.restart?.late ? 1 : 0),
    endedBy: s.endedBy,
  };
}

/** Run a list of actions from the start. Used by tests and by replays. */
export function play(shift: Shift, actions: Action[]): DeskState {
  return actions.reduce((st, a) => reduce(shift, st, a), initialState(shift));
}

export { secondsSinceSameCode };
