import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { clockSeconds, initialState, play, reduce, summarize, type Action, type DeskState } from "./desk.js";
import { evaluate } from "./rules.js";
import { referenceRow } from "./alarms.js";
import { bad, CODES, ok, rec, shiftWith, SHIFT_01 } from "./test-helpers.js";
import type { Shift } from "./types.js";

const two = shiftWith([rec("a", 1202, 100, { checks: { COMPUTER: ok() } }), rec("b", 1204, 160)]);

describe("the desk, one record at a time", () => {
  it("starts on the intro, then shows the first record with the clock at its arrival time", () => {
    const s0 = initialState(two);
    expect(s0.phase).toBe("intro");
    const s1 = reduce(two, s0, { type: "START", at: 0 });
    expect(s1.phase).toBe("review");
    expect(clockSeconds(two, s1)).toBe(100);
    expect(clockSeconds(two, reduce(two, s1, { type: "TICK", at: 12 }))).toBe(112);
  });

  it("drains propellant with time and charges 4 s for a check", () => {
    let s = play(two, [{ type: "START", at: 0 }, { type: "TICK", at: 10 }]);
    expect(s.fuel).toBe(590);
    s = reduce(two, s, { type: "CHECK", name: "COMPUTER", at: 10 });
    expect(s.fuel).toBe(586);
    expect(s.revealed.COMPUTER?.status).toBe("AGREES");
    // Pressing it again, or an unavailable check, costs nothing.
    expect(reduce(two, s, { type: "CHECK", name: "COMPUTER", at: 10 }).fuel).toBe(586);
    expect(reduce(two, s, { type: "CHECK", name: "RADAR", at: 10 }).fuel).toBe(586);
  });

  it("lets the player change the selection, but not sign without one", () => {
    let s = play(two, [{ type: "START", at: 0 }]);
    expect(reduce(two, s, { type: "SIGN", at: 5 }).filed).toHaveLength(0);
    s = reduce(two, s, { type: "SELECT", verdict: "GO", at: 5 });
    s = reduce(two, s, { type: "SELECT", verdict: "ABORT", at: 6 });
    expect(s.selected).toBe("ABORT");
    s = reduce(two, s, { type: "SELECT", verdict: null, at: 7 });
    expect(s.selected).toBeNull();
  });

  it("covers the evidence while the rulebook is open, but the clock and propellant keep running", () => {
    let s = play(two, [{ type: "START", at: 0 }]);
    s = reduce(two, s, { type: "OPEN_RULEBOOK", at: 2 });
    expect(s.rulebookOpen).toBe(true);
    const fuelOpen = reduce(two, s, { type: "TICK", at: 12 });
    expect(fuelOpen.fuel).toBe(588);
    // No checks, no selection, no signing while the book covers the desk.
    expect(reduce(two, s, { type: "CHECK", name: "COMPUTER", at: 3 }).revealed).toEqual({});
    expect(reduce(two, s, { type: "SELECT", verdict: "GO", at: 3 }).selected).toBeNull();
    expect(reduce(two, s, { type: "CLOSE_RULEBOOK", at: 4 }).rulebookOpen).toBe(false);
    expect(s.rulebookOpens).toBe(1);
  });

  it("files a supported verdict with no citation and moves to the next record", () => {
    const s = play(two, [
      { type: "START", at: 0 },
      { type: "SELECT", verdict: "GO", at: 8 },
      { type: "SIGN", at: 9 },
    ]);
    expect(s.filed).toHaveLength(1);
    expect(s.filed[0]).toMatchObject({ recordId: "a", verdict: "GO", supported: true, decisionSeconds: 9 });
    expect(s.citations).toHaveLength(0);
    expect(s.index).toBe(1);
    expect(s.selected).toBeNull();
    expect(s.revealed).toEqual({});
    expect(clockSeconds(two, s)).toBe(160);
  });

  it("issues a citation that names the rule when GO was not supported", () => {
    const s = play(two, [
      { type: "START", at: 0 },
      { type: "SELECT", verdict: "GO", at: 1 }, { type: "SIGN", at: 2 },
      { type: "SELECT", verdict: "GO", at: 3 }, { type: "SIGN", at: 4 },
    ]);
    expect(s.citations).toHaveLength(1);
    expect(s.citations[0]!.text).toContain("STOPPED");
    expect(s.filed[1]).toMatchObject({ supported: false, expected: "ABORT" });
  });

  it("issues a citation for an ABORT nothing supported", () => {
    const s = play(two, [{ type: "START", at: 0 }, { type: "SELECT", verdict: "ABORT", at: 1 }, { type: "SIGN", at: 2 }]);
    expect(s.citations[0]!.text).toContain("no rule in force called for stopping");
  });

  it("ends the shift after the last record", () => {
    const s = play(two, [
      { type: "START", at: 0 },
      { type: "SELECT", verdict: "GO", at: 1 }, { type: "SIGN", at: 2 },
      { type: "SELECT", verdict: "ABORT", at: 3 }, { type: "SIGN", at: 4 },
    ]);
    expect(s).toMatchObject({ phase: "ended", endedBy: "complete" });
    expect(summarize(s)).toMatchObject({ calls: 2, supported: 2, citations: 0, seconds: 4 });
    // Nothing changes after the end.
    expect(reduce(two, s, { type: "SELECT", verdict: "GO", at: 99 })).toBe(s);
  });

  it("ends the shift when propellant runs out", () => {
    const s = play(two, [{ type: "START", at: 0 }, { type: "TICK", at: 599 }, { type: "TICK", at: 601 }]);
    expect(s).toMatchObject({ phase: "ended", endedBy: "fuel", fuel: 0 });
  });

  it("ends the shift at the fifth citation", () => {
    const recs = Array.from({ length: 8 }, (_, i) => rec(`r${i}`, 1204, 100 + i * 10));
    const shift = shiftWith(recs);
    const actions: Action[] = [{ type: "START", at: 0 }];
    recs.forEach((_, i) => actions.push({ type: "SELECT", verdict: "GO", at: i * 2 + 1 }, { type: "SIGN", at: i * 2 + 2 }));
    const s = play(shift, actions);
    expect(s).toMatchObject({ phase: "ended", endedBy: "citations" });
    expect(s.citations).toHaveLength(5);
    expect(s.filed).toHaveLength(5);
  });

  it("plays shift-01's first record end to end, then the second arrives", () => {
    const s = play(SHIFT_01, [
      { type: "START", at: 0 },
      { type: "CHECK", name: "COMPUTER", at: 3 },
      { type: "OPEN_RULEBOOK", at: 6 },
      { type: "CLOSE_RULEBOOK", at: 12 },
      { type: "SELECT", verdict: "GO", at: 14 },
      { type: "SIGN", at: 15 },
    ]);
    expect(s.filed[0]).toMatchObject({ code: 1202, verdict: "GO", supported: true, checksRun: ["COMPUTER"] });
    expect(s).toMatchObject({ phase: "review", index: 1 });
    expect(clockSeconds(SHIFT_01, s)).toBe(181);
  });
});

// -------------------------------------------------------------------- properties

const shiftArb: fc.Arbitrary<Shift> = fc
  .array(
    fc.record({
      code: fc.constantFrom(...CODES),
      gap: fc.integer({ min: 1, max: 120 }),
      guidance: fc.constantFrom("FLYING" as const, "LOST" as const),
      radar: fc.constantFrom(null, ok(), bad()),
      computer: fc.constantFrom(null, ok(), bad()),
      crew: fc.constantFrom(null, ok(), bad()),
    }),
    { minLength: 1, maxLength: 11 },
  )
  .map((rows) => {
    let t = 60;
    return shiftWith(
      rows.map((r, i) => {
        t += r.gap;
        return rec(`r${i}`, r.code, t, { guidance: r.guidance, checks: { RADAR: r.radar, COMPUTER: r.computer, CREW: r.crew } });
      }),
    );
  });

const actionArb = (): fc.Arbitrary<Action["type"] | Action> => fc.constant("TICK");

/** Build random plays with increasing times. */
const playArb = fc
  .array(
    fc.oneof(
      fc.record({ kind: fc.constant("check" as const), name: fc.constantFrom("RADAR" as const, "COMPUTER" as const, "CREW" as const) }),
      fc.record({ kind: fc.constant("select" as const), verdict: fc.constantFrom("GO" as const, "ABORT" as const, null) }),
      fc.record({ kind: fc.constant("sign" as const) }),
      fc.record({ kind: fc.constant("open" as const) }),
      fc.record({ kind: fc.constant("close" as const) }),
    ),
    { maxLength: 60 },
  )
  .chain((ops) => fc.tuple(fc.constant(ops), fc.array(fc.integer({ min: 0, max: 40 }), { minLength: ops.length, maxLength: ops.length })))
  .map(([ops, dts]) => {
    let at = 0;
    const out: Action[] = [{ type: "START", at: 0 }];
    ops.forEach((op, i) => {
      at += dts[i]!;
      if (op.kind === "check") out.push({ type: "CHECK", name: op.name, at });
      else if (op.kind === "select") out.push({ type: "SELECT", verdict: op.verdict, at });
      else if (op.kind === "sign") out.push({ type: "SIGN", at });
      else if (op.kind === "open") out.push({ type: "OPEN_RULEBOOK", at });
      else out.push({ type: "CLOSE_RULEBOOK", at });
    });
    return out;
  });
void actionArb;

describe("properties", () => {
  it("a filed verdict never changes", () => {
    fc.assert(
      fc.property(shiftArb, playArb, (shift, actions) => {
        let s: DeskState = initialState(shift);
        let before: DeskState["filed"] = [];
        for (const a of actions) {
          s = reduce(shift, s, a);
          // Everything filed earlier is still there, unchanged and in order.
          expect(s.filed.slice(0, before.length)).toEqual(before);
          before = s.filed;
        }
      }),
      { numRuns: 200 },
    );
  });

  it("the same shift and the same inputs always give the same score", () => {
    fc.assert(
      fc.property(shiftArb, playArb, (shift, actions) => {
        const a = summarize(play(shift, actions));
        const b = summarize(play(JSON.parse(JSON.stringify(shift)) as Shift, JSON.parse(JSON.stringify(actions)) as Action[]));
        expect(a).toEqual(b);
      }),
      { numRuns: 200 },
    );
  });

  it("exactly one of GO and ABORT is supported for any record", () => {
    fc.assert(
      fc.property(shiftArb, (shift) => {
        shift.records.forEach((_, i) => {
          const e = evaluate(shift, i);
          expect(e.goSupported !== e.abortSupported).toBe(true);
          expect(e.supported).toBe(e.goSupported ? "GO" : "ABORT");
        });
      }),
      { numRuns: 200 },
    );
  });

  it("a citation is issued exactly when the filed verdict was not the supported one", () => {
    fc.assert(
      fc.property(shiftArb, playArb, (shift, actions) => {
        const s = play(shift, actions);
        expect(s.citations.length).toBe(s.filed.filter((f) => f.verdict !== f.expected).length);
        expect(s.citations.length).toBeLessThanOrEqual(shift.maxCitations);
        for (const f of s.filed) expect(f.supported).toBe(f.verdict === f.expected);
      }),
      { numRuns: 200 },
    );
  });

  it("propellant never goes up and never goes below zero, and time never goes backward", () => {
    fc.assert(
      fc.property(shiftArb, playArb, (shift, actions) => {
        let s = initialState(shift);
        for (const a of actions) {
          const next = reduce(shift, s, a);
          expect(next.fuel).toBeLessThanOrEqual(s.fuel);
          expect(next.fuel).toBeGreaterThanOrEqual(0);
          expect(next.now).toBeGreaterThanOrEqual(s.now);
          s = next;
        }
      }),
      { numRuns: 200 },
    );
  });

  it("every alarm code in shift-01 exists in the engine's alarm reference, and the rulebook defines them", () => {
    for (const r of SHIFT_01.records) {
      expect(referenceRow(r.code), `code ${r.code}`).toBeDefined();
      expect(SHIFT_01.rulebookCodes).toContain(r.code);
    }
    expect(SHIFT_01.rulebookCodes).toHaveLength(6);
  });
});

// -------------------------------------------------------------- bulletin and restart

import { SHIFT_01 as FULL } from "./test-helpers.js";
import type { Key } from "./keypad.js";

const SEQ: Key[] = ["VERB", "3", "7", "ENTR", "6", "5", "ENTR"];
const keys = (start: number, dt = 0.5): Action[] => SEQ.map((key, i) => ({ type: "KEY", key, at: start + i * dt }));

/** Play shift-01 up to the arrival of the restart record (r09), filing the supported verdict each time. */
function toRestart(): { state: DeskState; at: number } {
  const verdicts = FULL.records.slice(0, 8).map((_, i) => evaluate(FULL, i).supported);
  const actions: Action[] = [{ type: "START", at: 0 }];
  let at = 0;
  verdicts.forEach((v) => {
    at += 5;
    actions.push({ type: "SELECT", verdict: v, at }, { type: "SIGN", at: at + 1 });
    at += 1;
  });
  return { state: play(FULL, actions), at };
}

describe("shift-01 as authored", () => {
  it("has 11 records, six codes, and the expected supported verdicts", () => {
    expect(FULL.records).toHaveLength(11);
    expect(new Set(FULL.records.map((r) => r.code)).size).toBe(6);
    expect(FULL.records.map((_, i) => evaluate(FULL, i).supported)).toEqual(["GO", "GO", "GO", "ABORT", "ABORT", "GO", "GO", "GO", "GO", "ABORT", "GO"]);
  });

  it("repeats 1202 249 seconds after the last one at 07:10, and 18 seconds after at 08:19 (as in the mockups)", () => {
    expect(FULL.records[6]).toMatchObject({ code: 1202, arrivesAt: 430 });
    expect(FULL.records[8]).toMatchObject({ code: 1202, arrivesAt: 499 });
    expect(499 - FULL.records[7]!.arrivesAt).toBe(18);
    expect(430 - FULL.records[1]!.arrivesAt).toBe(249);
  });

  it("calls for re-entry only on r09, the one fast repeat that arrives after B1", () => {
    expect(FULL.records.map((_, i) => evaluate(FULL, i).needsReentry).map((b, i) => (b ? i : -1)).filter((i) => i >= 0)).toEqual([8]);
  });

  it("every record's alarm code is defined in the rulebook and in the alarm reference", () => {
    for (const r of FULL.records) {
      expect(FULL.rulebookCodes).toContain(r.code);
      expect(referenceRow(r.code)).toBeDefined();
    }
  });

  it("a player who files every supported verdict gets no citations", () => {
    const actions: Action[] = [{ type: "START", at: 0 }];
    let at = 0;
    FULL.records.forEach((_, i) => {
      if (evaluate(FULL, i).needsReentry) {
        actions.push(...keys(at + 1));
        at += 5;
      }
      at += 5;
      actions.push({ type: "SELECT", verdict: evaluate(FULL, i).supported, at }, { type: "SIGN", at: at + 1 });
      at += 1;
    });
    const s = play(FULL, actions);
    expect(s).toMatchObject({ phase: "ended", endedBy: "complete" });
    expect(s.citations).toEqual([]);
    expect(summarize(s)).toMatchObject({ calls: 11, supported: 11, goCalls: 8, abortCalls: 3, reentries: 1, reentriesLate: 0 });
  });
});

describe("restart", () => {
  it("starts when the fast repeat arrives after B1, and turns off GO, ABORT and SIGN & FILE", () => {
    const { state, at } = toRestart();
    expect(state.index).toBe(8);
    expect(state.restart).toMatchObject({ recordId: "r09", late: false });
    expect(state.restart!.deadline).toBe(state.arrivedNow + 6);
    let s = reduce(FULL, state, { type: "SELECT", verdict: "GO", at: at + 1 });
    expect(s.selected).toBeNull();
    s = reduce(FULL, state, { type: "SIGN", at: at + 1 });
    expect(s.filed).toHaveLength(state.filed.length);
    expect(reduce(FULL, state, { type: "CHECK", name: "COMPUTER", at: at + 1 }).revealed).toEqual({});
    expect(reduce(FULL, state, { type: "OPEN_RULEBOOK", at: at + 1 }).rulebookOpen).toBe(false);
  });

  it("keeps propellant draining during the restart", () => {
    const { state, at } = toRestart();
    expect(reduce(FULL, state, { type: "TICK", at: at + 3 }).fuel).toBe(state.fuel - 3);
  });

  it("accepts the sequence inside the window with no citation, then lets the player decide", () => {
    const { state, at } = toRestart();
    const s = keys(at + 1).reduce((st, a) => reduce(FULL, st, a), state);
    expect(s.restart).toBeNull();
    expect(s.reentries).toEqual([{ recordId: "r09", seconds: expect.any(Number), late: false }]);
    expect(s.citations).toEqual([]);
    const filed = reduce(FULL, reduce(FULL, s, { type: "SELECT", verdict: "GO", at: at + 6 }), { type: "SIGN", at: at + 7 });
    expect(filed.filed.at(-1)).toMatchObject({ recordId: "r09", supported: true });
  });

  it("issues exactly one citation when the window is missed, keeps the keypad open, and still lets the player finish", () => {
    const { state, at } = toRestart();
    let s = reduce(FULL, state, { type: "TICK", at: state.arrivedNow + 7 });
    expect(s.citations).toHaveLength(1);
    expect(s.citations[0]!.text).toContain("not completed within 6 seconds");
    expect(s.restart).toMatchObject({ late: true });
    s = reduce(FULL, s, { type: "TICK", at: state.arrivedNow + 20 });
    expect(s.citations).toHaveLength(1);
    s = keys(state.arrivedNow + 21).reduce((st, a) => reduce(FULL, st, a), s);
    expect(s.restart).toBeNull();
    expect(s.reentries[0]!.late).toBe(true);
    expect(summarize(s).reentriesLate).toBe(1);
    void at;
  });

  it("an operator error does not end the window or cost a citation by itself", () => {
    const { state, at } = toRestart();
    const wrong: Action[] = ["VERB", "1", "6", "ENTR"].map((key, i) => ({ type: "KEY", key: key as Key, at: at + 1 + i * 0.3 }));
    const s = wrong.reduce((st, a) => reduce(FULL, st, a), state);
    expect(s.restart!.keypad.error).toBe(true);
    expect(s.citations).toEqual([]);
  });

  it("does not start a restart for the same fast repeat before B1 took effect", () => {
    const early = shiftWith([rec("a", 1202, 280), rec("b", 1202, 298), rec("c", 1105, 340)]);
    const s = play(early, [{ type: "START", at: 0 }, { type: "SELECT", verdict: "GO", at: 1 }, { type: "SIGN", at: 2 }]);
    expect(s.index).toBe(1);
    expect(s.restart).toBeNull();
  });
});

// ------------------------------------------------- properties about bulletins and restart

const anyKey = fc.constantFrom(...(["VERB", "NOUN", "+", "-", "0", "1", "3", "5", "6", "7", "CLR", "ENTR", "RSET", "PRO", "HELP"] as Key[]));

const playWithKeys = fc
  .array(
    fc.oneof(
      fc.record({ kind: fc.constant("key" as const), key: anyKey, dt: fc.integer({ min: 0, max: 4 }) }),
      fc.record({ kind: fc.constant("select" as const), verdict: fc.constantFrom("GO" as const, "ABORT" as const), dt: fc.integer({ min: 0, max: 8 }) }),
      fc.record({ kind: fc.constant("sign" as const), dt: fc.integer({ min: 0, max: 8 }) }),
      fc.record({ kind: fc.constant("check" as const), name: fc.constantFrom("RADAR" as const, "COMPUTER" as const, "CREW" as const), dt: fc.integer({ min: 0, max: 8 }) }),
    ),
    { maxLength: 120 },
  )
  .map((ops) => {
    let at = 0;
    const out: Action[] = [{ type: "START", at: 0 }];
    for (const op of ops) {
      at += op.dt;
      if (op.kind === "key") out.push({ type: "KEY", key: op.key, at });
      else if (op.kind === "select") out.push({ type: "SELECT", verdict: op.verdict, at });
      else if (op.kind === "sign") out.push({ type: "SIGN", at });
      else out.push({ type: "CHECK", name: op.name, at });
    }
    return out;
  });

describe("bulletin and restart properties", () => {
  it("a bulletin never affects a record that arrived before it took effect", () => {
    const b1 = FULL.bulletins[0]!.effectiveAt;
    fc.assert(
      fc.property(playWithKeys, (actions) => {
        let s = initialState(FULL);
        for (const a of actions) {
          s = reduce(FULL, s, a);
          if (s.phase !== "review") continue;
          const r = FULL.records[s.index]!;
          if (r.arrivesAt < b1) {
            expect(s.restart).toBeNull();
          }
        }
        for (const re of s.reentries) expect(FULL.records.find((r) => r.id === re.recordId)!.arrivesAt).toBeGreaterThanOrEqual(b1);
        for (const f of s.filed) {
          const rec = FULL.records.find((r) => r.id === f.recordId)!;
          expect(f.ruleIds.includes("B1")).toBe(rec.arrivesAt >= b1);
        }
      }),
      { numRuns: 200 },
    );
  });

  it("nothing is filed while a restart is in progress", () => {
    fc.assert(
      fc.property(playWithKeys, (actions) => {
        let s = initialState(FULL);
        for (const a of actions) {
          const next = reduce(FULL, s, a);
          if (s.restart) expect(next.filed.length).toBe(s.filed.length);
          s = next;
        }
      }),
      { numRuns: 200 },
    );
  });

  it("a missed restart window costs exactly one citation, however long the player takes", () => {
    fc.assert(
      fc.property(playWithKeys, (actions) => {
        const s = play(FULL, actions);
        const restartCitations = s.citations.filter((c) => c.text.includes("re-entry"));
        expect(restartCitations.length).toBeLessThanOrEqual(1);
      }),
      { numRuns: 200 },
    );
  });
});
