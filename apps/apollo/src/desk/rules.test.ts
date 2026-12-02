import { describe, expect, it } from "vitest";
import { evaluate, rulesInForce, secondsSinceSameCode } from "./rules.js";
import { bad, ok, rec, shiftWith } from "./test-helpers.js";

describe("rules", () => {
  it("supports GO when guidance is flying and nothing disagrees", () => {
    const s = shiftWith([rec("a", 1202, 100, { checks: { COMPUTER: ok() } })]);
    expect(evaluate(s, 0)).toMatchObject({ supported: "GO", goSupported: true, abortSupported: false });
  });

  it("supports ABORT when guidance is lost, whatever the code", () => {
    for (const code of [1202, 1105, 1107]) {
      const s = shiftWith([rec("a", code, 100, { guidance: "LOST" })]);
      expect(evaluate(s, 0).supported).toBe("ABORT");
    }
  });

  it("supports ABORT for a stopped-level alarm (1204)", () => {
    const e = evaluate(shiftWith([rec("a", 1204, 100)]), 0);
    expect(e.supported).toBe("ABORT");
    expect(e.blockers.map((b) => b.id)).toEqual(["R2"]);
  });

  it("counts a disagreeing check even if the player never presses it", () => {
    const s = shiftWith([rec("a", 1203, 100, { checks: { RADAR: ok(), CREW: bad() } })]);
    expect(evaluate(s, 0).supported).toBe("ABORT");
  });

  it("does not count a check that is not available", () => {
    expect(evaluate(shiftWith([rec("a", 1203, 100, { checks: { CREW: null } })]), 0).supported).toBe("GO");
  });

  it("measures the gap to the previous arrival of the same code", () => {
    const s = shiftWith([rec("a", 1202, 100), rec("b", 1105, 150), rec("c", 1202, 349)]);
    expect([0, 1, 2].map((i) => secondsSinceSameCode(s, i))).toEqual([null, null, 249]);
  });

  it("applies a bulletin only to records that arrive at or after it takes effect", () => {
    const s = shiftWith([rec("a", 1202, 329), rec("b", 1202, 330)]);
    expect(rulesInForce(s, s.records[0]!).map((r) => r.id)).not.toContain("B1");
    expect(rulesInForce(s, s.records[1]!).map((r) => r.id)).toContain("B1");
  });

  it("asks for re-entry for a fast repeat after B1, and not for the same repeat before it", () => {
    // Both pairs repeat 18 s after the earlier one. B1 takes effect at 330 s (05:30).
    const s = shiftWith([rec("a", 1202, 280), rec("b", 1202, 298), rec("c", 1105, 340), rec("d", 1202, 400), rec("e", 1202, 418)]);
    expect(evaluate(s, 1).needsReentry).toBe(false); // before B1
    expect(evaluate(s, 4).needsReentry).toBe(true); // after B1
    expect(evaluate(s, 3).needsReentry).toBe(false); // gap 102 s
    expect(evaluate(s, 0).needsReentry).toBe(false); // first of its code
  });

  it("does not ask for re-entry when the gap is longer than 20 seconds", () => {
    const s = shiftWith([rec("a", 1202, 340), rec("b", 1202, 361)]);
    expect(evaluate(s, 1).needsReentry).toBe(false);
  });
});
