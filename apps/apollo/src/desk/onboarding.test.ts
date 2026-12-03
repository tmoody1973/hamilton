import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { COACH_STEPS, coachHint, coachIndex, practiceShift } from "./coach.js";
import { initialState, play, reduce, type Action } from "./desk.js";
import { PLAIN_ALARM, PLAIN_CHECK, PLAIN_LEVEL, PLAIN_MARK, PLAIN_SET_BY, quickRules } from "./plain.js";
import { evaluate, rulesInForce } from "./rules.js";
import { SHIFT_01 } from "./test-helpers.js";
import { CHECK_NAMES } from "./types.js";

describe("plain-English words", () => {
  it("cover every alarm, set-by, mark and check the shift can show", () => {
    for (const c of SHIFT_01.rulebookCodes) expect(PLAIN_ALARM[c], `alarm ${c}`).toBeTruthy();
    for (const r of SHIFT_01.records) {
      expect(PLAIN_ALARM[r.code], r.id).toBeTruthy();
      expect(PLAIN_SET_BY[r.setBy], r.setBy).toBeTruthy();
      expect(PLAIN_MARK[r.mark], r.mark).toBeTruthy();
    }
    for (const lvl of ["noted", "recovered", "stopped"] as const) expect(PLAIN_LEVEL[lvl]).toBeTruthy();
    for (const c of CHECK_NAMES) expect(PLAIN_CHECK[c]).toBeTruthy();
  });
  it("stay short enough to read at a glance (two sentences at most)", () => {
    for (const t of Object.values(PLAIN_ALARM)) expect(t.split(/\.\s/).length, t).toBeLessThanOrEqual(3);
  });
});

describe("quick rules", () => {
  it("list exactly the rules the scoring uses for each record, in the same order", () => {
    SHIFT_01.records.forEach((r) => {
      expect(quickRules(SHIFT_01, r).map((q) => q.id)).toEqual(rulesInForce(SHIFT_01, r).map((x) => x.id));
    });
  });
  it("lead to the scored call: a rule that blocks GO is on the list whenever the call is ABORT", () => {
    SHIFT_01.records.forEach((r, i) => {
      const ev = evaluate(SHIFT_01, i);
      const shown = new Set(quickRules(SHIFT_01, r).map((q) => q.id));
      for (const b of ev.blockers) expect(shown.has(b.id), `${r.id} blocker ${b.id}`).toBe(true);
      if (ev.supported === "ABORT") expect(ev.blockers.length).toBeGreaterThan(0);
    });
  });
});

describe("the practice case", () => {
  const P = practiceShift(SHIFT_01);
  it("is one 1202 where steering is flying, nothing disagrees, and GO is the supported call", () => {
    expect(P.records).toHaveLength(1);
    expect(P.records[0]!.code).toBe(1202);
    expect(P.bulletins).toEqual([]);
    expect(evaluate(P, 0).supported).toBe("GO");
    expect(P.records[0]!.checks.RADAR?.status).toBe("AGREES");
  });
  it("does not change the real shift", () => {
    expect(SHIFT_01.records).toHaveLength(11);
    expect(SHIFT_01.records[0]!.id).toBe("r01");
  });
});

describe("the coach", () => {
  const P = practiceShift(SHIFT_01);
  const started = play(P, [{ type: "START", at: 0 }]);
  const idx = (id: string) => COACH_STEPS.findIndex((s) => s.id === id);

  it("waits on the steps that need an action, and moves on only when the player does it", () => {
    expect(coachIndex(idx("check"), started)).toBe(idx("check"));
    const checked = reduce(P, started, { type: "CHECK", name: "RADAR", at: 1 });
    expect(coachIndex(idx("check"), checked)).toBe(idx("rules"));
    expect(coachIndex(idx("go"), checked)).toBe(idx("go"));
    const go = reduce(P, checked, { type: "SELECT", verdict: "GO", at: 2 });
    expect(coachIndex(idx("go"), go)).toBe(idx("sign"));
    const filed = reduce(P, go, { type: "SIGN", at: 3 });
    expect(coachIndex(idx("sign"), filed)).toBe(COACH_STEPS.length);
    expect(filed.phase).toBe("ended");
  });
  it("gives a hint when the player picks ABORT, and none otherwise", () => {
    expect(coachHint(started)).toBeNull();
    expect(coachHint(reduce(P, started, { type: "SELECT", verdict: "ABORT", at: 1 }))).toContain("Press GO");
  });
  it("for any sequence of player actions, never points past the end and finishes once the record is filed", () => {
    const action = fc.oneof(
      fc.constant({ type: "CHECK", name: "RADAR" } as const),
      fc.constant({ type: "CHECK", name: "COMPUTER" } as const),
      fc.constantFrom({ type: "SELECT", verdict: "GO" } as const, { type: "SELECT", verdict: "ABORT" } as const, { type: "SELECT", verdict: null } as const),
      fc.constant({ type: "SIGN" } as const),
      fc.constant({ type: "OPEN_RULEBOOK" } as const),
      fc.constant({ type: "CLOSE_RULEBOOK" } as const),
    );
    fc.assert(
      fc.property(fc.array(action, { maxLength: 15 }), fc.integer({ min: 0, max: COACH_STEPS.length }), (acts, requested) => {
        let s = initialState(P);
        s = reduce(P, s, { type: "START", at: 0 });
        acts.forEach((a, k) => { s = reduce(P, s, { ...a, at: k + 1 } as Action); });
        const i = coachIndex(requested, s);
        expect(i).toBeGreaterThanOrEqual(0);
        expect(i).toBeLessThanOrEqual(COACH_STEPS.length);
        if (s.filed.length > 0) expect(i).toBe(COACH_STEPS.length);
      }),
      { numRuns: 200 },
    );
  });
});
