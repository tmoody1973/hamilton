import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SHIFT_01 } from "../desk/test-helpers.js";
import type { Shift } from "../desk/types.js";
import { checkShift } from "./check-citations.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const mutate = (f: (s: Shift) => void): Shift => {
  const s = JSON.parse(JSON.stringify(SHIFT_01)) as Shift;
  f(s);
  return s;
};

describe("citation checker (against reference/apollo-11)", () => {
  it("accepts shift-01", () => {
    expect(checkShift(SHIFT_01, root)).toEqual([]);
  });

  it("finds a wrong line number", () => {
    const p = checkShift(mutate((s) => (s.records[0]!.source.line = 968)), root);
    expect(p.map((x) => x.message).join("\n")).toContain("is code 01203, not 01202");
  });

  it("finds a line that is not an alarm list entry", () => {
    const p = checkShift(mutate((s) => (s.records[0]!.source.line = 1)), root);
    expect(p[0]!.message).toContain("is not an alarm list entry");
  });

  it("finds a wrong name, set-by or source mark", () => {
    expect(checkShift(mutate((s) => (s.records[0]!.name = "EXECUTIVE OVERFLOW")), root)[0]!.message).toContain("does not match the 1969 list");
    expect(checkShift(mutate((s) => (s.records[0]!.setBy = "WAITLIST")), root)[0]!.message).toContain("set by");
    expect(checkShift(mutate((s) => (s.records[0]!.mark = "**")), root)[0]!.message).toContain("source mark");
  });

  it("finds a missing file and a stale commit", () => {
    expect(checkShift(mutate((s) => (s.records[0]!.source.file = "NOPE.agc")), root)[0]!.message).toContain("does not exist");
    expect(checkShift(mutate((s) => (s.apolloCommit = "0000000")), root)[0]!.message).toContain("does not match reference/apollo-11");
  });

  it("accepts a name that continues on the next line (1107 and 1204)", () => {
    const s = mutate((x) => {
      const r = x.records[0]!;
      r.code = 1107;
      r.name = "PHASE TABLE FAILURE. ASSUME ERASABLE MEMORY IS SUSPECT.";
      r.setBy = "RESTART";
      r.mark = "";
      r.source.line = 964;
    });
    expect(checkShift(s, root)).toEqual([]);
    const t = mutate((x) => {
      const r = x.records[0]!;
      r.code = 1204;
      r.name = "WAITLIST, VARDELAY, FIXDELAY, OR LONGCALL CALLED WITH ZERO OR NEGATIVE DELTA-TIME";
      r.setBy = "WAITLIST ROUTINES";
      r.mark = "**";
      r.source.line = 969;
    });
    expect(checkShift(t, root)).toEqual([]);
  });
});
