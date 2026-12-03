// Reading an alarm on the DSKY, the way the crew did: VERB 0 5, NOUN 0 9, ENTR.
// From the 1969 source (ASSEMBLY_AND_OPERATION_INFORMATION.agc): verb 05 "display octal comp 1,2,3 in R1,R2,R3" (line 170),
// noun 09 "alarm codes" (line 295). An alarm turns on the PROG light without displaying anything (ALARM_AND_ABORT.agc line 48).
import type { Key } from "./keypad.js";

export const READ_VERB = "05";
export const READ_NOUN = "09";

export type ReadoutStage = "idle" | "verb" | "noun" | "shown";
export interface ReadoutState {
  stage: ReadoutStage;
  verb: string;
  noun: string;
  /** OPR ERR: lit after a wrong ENTR, until the next key. */
  error: boolean;
  /** The PROG light. On when an alarm arrives, off when the player presses RSET. */
  prog: boolean;
}

export const initialReadout = (): ReadoutState => ({ stage: "idle", verb: "", noun: "", error: false, prog: true });

const isDigit = (k: Key): boolean => /^[0-9]$/.test(k);

export function pressReadout(prev: ReadoutState, key: Key): ReadoutState {
  // RSET turns off the PROG light at any time, as on the real DSKY. It also clears a half-typed entry.
  if (key === "RSET") return prev.stage === "shown" ? { ...prev, prog: false, error: false } : { ...initialReadout(), prog: false };
  if (prev.stage === "shown") return prev;
  const s: ReadoutState = { ...prev, error: false };
  if (key === "VERB") return { ...s, stage: "verb", verb: "", noun: "" };
  if (key === "NOUN") return s.stage === "verb" || s.stage === "noun" ? { ...s, stage: "noun", noun: "" } : s;
  if (key === "CLR") {
    if (s.stage === "noun") return { ...s, noun: s.noun.slice(0, -1) };
    if (s.stage === "verb") return { ...s, verb: s.verb.slice(0, -1) };
    return s;
  }
  if (isDigit(key)) {
    if (s.stage === "verb" && s.verb.length < 2) return { ...s, verb: s.verb + key };
    if (s.stage === "noun" && s.noun.length < 2) return { ...s, noun: s.noun + key };
    return s;
  }
  if (key === "ENTR") {
    if (s.stage === "idle") return s;
    return s.verb === READ_VERB && s.noun === READ_NOUN ? { ...s, stage: "shown" } : { ...initialReadout(), prog: s.prog, error: true };
  }
  return s;
}

/** What the VERB and NOUN windows show: typed digits, padded with blanks. */
export function verbNounDigits(r: ReadoutState): { verb: string; noun: string } {
  if (r.stage === "shown") return { verb: READ_VERB, noun: READ_NOUN };
  const pad = (v: string) => (v + "  ").slice(0, 2);
  return { verb: pad(r.verb), noun: pad(r.noun) };
}
