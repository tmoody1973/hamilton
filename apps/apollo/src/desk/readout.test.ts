import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { KEYS, type Key } from "./keypad.js";
import { initialReadout, pressReadout, verbNounDigits, type ReadoutState } from "./readout.js";
import { play } from "./desk.js";
import { SHIFT_01 } from "./test-helpers.js";

const press = (keys: Key[], s: ReadoutState = initialReadout()) => keys.reduce(pressReadout, s);
const V05N09E: Key[] = ["VERB", "0", "5", "NOUN", "0", "9", "ENTR"];

describe("reading an alarm on the DSKY (VERB 05 NOUN 09 ENTR)", () => {
  it("starts with the PROG light on and nothing displayed", () => {
    const s = initialReadout();
    expect(s.prog).toBe(true);
    expect(s.stage).toBe("idle");
  });
  it("shows the codes after exactly the crew's sequence", () => {
    const s = press(V05N09E);
    expect(s.stage).toBe("shown");
    expect(verbNounDigits(s)).toEqual({ verb: "05", noun: "09" });
  });
  it("lights OPR ERR on a wrong verb or noun, and lets the player start again", () => {
    const wrong = press(["VERB", "0", "6", "NOUN", "0", "9", "ENTR"]);
    expect(wrong.stage).toBe("idle");
    expect(wrong.error).toBe(true);
    expect(press(V05N09E, wrong).stage).toBe("shown");
  });
  it("lets CLR fix a typo", () => {
    expect(press(["VERB", "0", "6", "CLR", "5", "NOUN", "0", "9", "ENTR"]).stage).toBe("shown");
  });
  it("turns the PROG light off with RSET, keeping the display", () => {
    const s = press([...V05N09E, "RSET"]);
    expect(s.prog).toBe(false);
    expect(s.stage).toBe("shown");
  });
  it("property: only a sequence that ends VERB 05 NOUN 09 ENTR (after any VERB) ever shows the codes", () => {
    const key = fc.constantFrom<Key>(...KEYS);
    fc.assert(
      fc.property(fc.array(key, { maxLength: 30 }), (keys) => {
        let s = initialReadout();
        let shownAt = -1;
        keys.forEach((k, i) => {
          const before = s.stage;
          s = pressReadout(s, k);
          if (before !== "shown" && s.stage === "shown") shownAt = i;
        });
        if (shownAt >= 0) {
          // The keys that produced it: the last VERB before ENTR, then 0 5, NOUN, 0 9 (CLR may fix typos in between).
          expect(keys[shownAt]).toBe("ENTR");
          expect(keys.slice(0, shownAt).lastIndexOf("VERB")).toBeGreaterThanOrEqual(0);
        }
        // Once shown, nothing but RSET changes it, and RSET only turns the light off.
        if (s.stage === "shown") expect(verbNounDigits(s)).toEqual({ verb: "05", noun: "09" });
      }),
      { numRuns: 300 },
    );
  });
});

describe("the readout in the game", () => {
  it("resets to PROG on for every new record", () => {
    const t = (at: number) => at;
    const st = play(SHIFT_01, [
      { type: "START", at: t(0) },
      ...V05N09E.map((key, i) => ({ type: "KEY" as const, key, at: t(1 + i * 0.2) })),
      { type: "SELECT", verdict: "GO", at: t(3) },
      { type: "SIGN", at: t(4) },
    ]);
    expect(st.index).toBe(1);
    expect(st.readout.stage).toBe("idle");
    expect(st.readout.prog).toBe(true);
  });
});
