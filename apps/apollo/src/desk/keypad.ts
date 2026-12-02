// The restart keypad. VERB 37 ENTR 65 ENTR is accepted; anything else is an operator error.
// The verb and program numbers are authored for this training shift.
export const KEYS = ["VERB", "NOUN", "+", "-", "7", "8", "9", "CLR", "4", "5", "6", "ENTR", "1", "2", "3", "KEY REL", "0", "RSET", "PRO", "HELP"] as const;
export type Key = (typeof KEYS)[number];

export const REQUIRED_VERB = "37";
export const REQUIRED_PROGRAM = "65";

export type Stage = "idle" | "verb" | "program" | "accepted";

export interface KeypadState {
  stage: Stage;
  verb: string;
  program: string;
  /** True after a wrong ENTR, until the next key. Shown as OPR ERR. */
  error: boolean;
  /** True after HELP. */
  help: boolean;
}

export const initialKeypad = (): KeypadState => ({ stage: "idle", verb: "", program: "", error: false, help: false });

const isDigit = (k: Key): boolean => /^[0-9]$/.test(k);

export function pressKey(prev: KeypadState, key: Key): KeypadState {
  if (prev.stage === "accepted") return prev;
  const s: KeypadState = { ...prev, error: false };
  if (key === "HELP") return { ...s, help: true };
  s.help = false;
  if (key === "RSET") return initialKeypad();

  switch (s.stage) {
    case "idle":
      return key === "VERB" ? { ...s, stage: "verb", verb: "", program: "" } : s;

    case "verb":
      if (isDigit(key)) return s.verb.length < 2 ? { ...s, verb: s.verb + key } : s;
      if (key === "CLR") return s.verb.length > 0 ? { ...s, verb: s.verb.slice(0, -1) } : { ...s, stage: "idle" };
      if (key === "VERB") return { ...s, verb: "" };
      if (key === "ENTR") return s.verb === REQUIRED_VERB ? { ...s, stage: "program", program: "" } : { ...initialKeypad(), error: true };
      return s;

    case "program":
      if (isDigit(key)) return s.program.length < 2 ? { ...s, program: s.program + key } : s;
      if (key === "CLR") return { ...s, program: s.program.slice(0, -1) };
      if (key === "VERB") return { ...s, stage: "verb", verb: "", program: "" };
      if (key === "ENTR") return s.program === REQUIRED_PROGRAM ? { ...s, stage: "accepted" } : { ...initialKeypad(), error: true };
      return s;

    default:
      return s;
  }
}

/** What the LCD line shows. Idle shows the target verb as a prompt. */
export function lcdLine(k: KeypadState): string {
  if (k.stage === "accepted") return "ACCEPTED";
  if (k.error) return "OPR ERR";
  if (k.stage === "idle") return "V37 _ _";
  const pad = (v: string) => (v + "__").slice(0, 2).split("").join(" ");
  return k.stage === "verb" ? `V ${pad(k.verb)}  _ _` : `V37  ${pad(k.program)}`;
}

/** Map a physical keyboard key to a keypad key, or null. */
export function fromKeyboard(e: { key: string }): Key | null {
  if (/^[0-9]$/.test(e.key)) return e.key as Key;
  switch (e.key.toLowerCase()) {
    case "v": return "VERB";
    case "n": return "NOUN";
    case "enter": return "ENTR";
    case "backspace": return "CLR";
    case "r": return "RSET";
    case "h": return "HELP";
    case "+": return "+";
    case "-": return "-";
    default: return null;
  }
}
