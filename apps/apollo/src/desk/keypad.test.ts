import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fromKeyboard, initialKeypad, KEYS, lcdLine, pressKey, type Key, type KeypadState } from "./keypad.js";

const type = (keys: Key[], from: KeypadState = initialKeypad()) => keys.reduce(pressKey, from);

describe("the restart keypad", () => {
  it("starts on the V37 prompt", () => {
    expect(lcdLine(initialKeypad())).toBe("V37 _ _");
  });

  it("accepts VERB 3 7 ENTR 6 5 ENTR", () => {
    const k = type(["VERB", "3", "7", "ENTR", "6", "5", "ENTR"]);
    expect(k.stage).toBe("accepted");
    expect(lcdLine(k)).toBe("ACCEPTED");
  });

  it("fills the line as you type", () => {
    expect(lcdLine(type(["VERB"]))).toBe("V _ _  _ _");
    expect(lcdLine(type(["VERB", "3"]))).toBe("V 3 _  _ _");
    expect(lcdLine(type(["VERB", "3", "7", "ENTR", "6"]))).toBe("V37  6 _");
  });

  it("CLR clears the last entry", () => {
    expect(lcdLine(type(["VERB", "3", "8", "CLR"]))).toBe("V 3 _  _ _");
    expect(lcdLine(type(["VERB", "3", "7", "ENTR", "6", "4", "CLR", "5", "ENTR"]))).toBe("ACCEPTED");
    // CLR on an empty verb goes back to the prompt.
    expect(type(["VERB", "CLR"]).stage).toBe("idle");
  });

  it("shows OPR ERR for a wrong verb or program, and starts over", () => {
    const wrongVerb = type(["VERB", "1", "6", "ENTR"]);
    expect(lcdLine(wrongVerb)).toBe("OPR ERR");
    expect(wrongVerb.stage).toBe("idle");
    const wrongProgram = type(["VERB", "3", "7", "ENTR", "6", "4", "ENTR"]);
    expect(lcdLine(wrongProgram)).toBe("OPR ERR");
    expect(wrongProgram.stage).toBe("idle");
    // The next key clears the error.
    expect(lcdLine(pressKey(wrongProgram, "VERB"))).toBe("V _ _  _ _");
  });

  it("refuses ENTR on a short verb", () => {
    expect(type(["VERB", "3", "ENTR"]).error).toBe(true);
  });

  it("RSET starts over; HELP only sets a flag; other keys do nothing", () => {
    expect(type(["VERB", "3", "RSET"])).toEqual(initialKeypad());
    expect(type(["HELP"]).help).toBe(true);
    expect(type(["NOUN", "+", "-", "KEY REL", "PRO"])).toEqual(initialKeypad());
  });

  it("does not take digits before VERB, and caps each field at two digits", () => {
    expect(type(["3", "7", "ENTR"]).stage).toBe("idle");
    expect(type(["VERB", "3", "7", "1"]).verb).toBe("37");
  });

  it("stays accepted", () => {
    const k = type(["VERB", "3", "7", "ENTR", "6", "5", "ENTR"]);
    expect(pressKey(k, "RSET")).toBe(k);
  });

  it("maps the physical keyboard", () => {
    expect(fromKeyboard({ key: "7" })).toBe("7");
    expect(fromKeyboard({ key: "v" })).toBe("VERB");
    expect(fromKeyboard({ key: "Enter" })).toBe("ENTR");
    expect(fromKeyboard({ key: "Backspace" })).toBe("CLR");
    expect(fromKeyboard({ key: "q" })).toBeNull();
  });

  it("property: only the exact sequence is ever accepted", () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...KEYS), { maxLength: 30 }), (keys) => {
        const k = type(keys);
        if (k.stage !== "accepted") return;
        // Replaying without CLR and RSET noise: the accepted run must contain the whole sequence in order.
        const seq = ["VERB", "3", "7", "ENTR", "6", "5", "ENTR"];
        let at = 0;
        for (const key of keys) if (key === seq[at]) at++;
        expect(at).toBe(seq.length);
      }),
      { numRuns: 500 },
    );
  });
});
