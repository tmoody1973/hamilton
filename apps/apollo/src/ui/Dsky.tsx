import { fiveDigits } from "../desk/alarms.js";
import type { DeskState } from "../desk/desk.js";
import type { Key } from "../desk/keypad.js";
import { verbNounDigits } from "../desk/readout.js";
import type { Shift } from "../desk/types.js";

// The DSKY, drawn from scratch in the layout of the real unit (lamp colors: aviation white and yellow;
// see docs/apollo-facts.md and the labeled NASA diagram on the About page). No code or art from yaDSKY.
type Lamp = { label: string; color: "white" | "yellow"; on: boolean };

const KEY_ROWS: (Key | null)[][] = [
  ["VERB", "+", "7", "8", "9", "CLR", "ENTR"],
  ["NOUN", "-", "4", "5", "6", "PRO", "RSET"],
  [null, "0", "1", "2", "3", "KEY REL", null],
];
const KEY_NAME: Partial<Record<Key, string>> = {
  VERB: "Verb", NOUN: "Noun", "+": "Plus", "-": "Minus", CLR: "Clear", ENTR: "Enter", PRO: "Proceed", RSET: "Reset", "KEY REL": "Key release",
};

export function Dsky({ shift, state, onKey }: { shift: Shift; state: DeskState; onKey: (k: Key) => void }) {
  const record = shift.records[state.index]!;
  const r = state.readout;
  const restart = state.restart;
  const err = r.error || !!restart?.keypad.error;
  const lamps: Lamp[] = [
    { label: "UPLINK ACTY", color: "white", on: false },
    { label: "TEMP", color: "yellow", on: false },
    { label: "NO ATT", color: "white", on: false },
    { label: "GIMBAL LOCK", color: "yellow", on: false },
    { label: "STBY", color: "white", on: false },
    { label: "PROG", color: "yellow", on: r.prog },
    { label: "KEY REL", color: "white", on: false },
    { label: "RESTART", color: "yellow", on: !!restart },
    { label: "OPR ERR", color: "white", on: err },
    { label: "TRACKER", color: "yellow", on: false },
    { label: "", color: "white", on: false },
    { label: "ALT", color: "yellow", on: false },
    { label: "", color: "white", on: false },
    { label: "VEL", color: "yellow", on: false },
  ];
  const vn = restart ? { verb: (restart.keypad.verb + "  ").slice(0, 2), noun: (restart.keypad.program + "  ").slice(0, 2) } : verbNounDigits(r);
  const shown = !restart && r.stage === "shown";
  const regs = shown ? [fiveDigits(record.code), "00000", "00000"] : ["", "", ""];
  const lit = lamps.filter((l) => l.on).map((l) => l.label);
  return (
    <section className="dsky-unit" aria-label="DSKY, the computer's display and keyboard" data-coach="dsky">
      <div className="dsky-top">
        <div className="dsky-lamps" role="img" aria-label={`Warning lights${lit.length ? `: ${lit.join(", ")} on` : ": all off"}`}>
          {lamps.map((l, i) => <span key={i} className={`lamp lamp-${l.color}${l.on ? " on" : ""}`}>{l.label}</span>)}
        </div>
        <div className="dsky-display" role="status" aria-live="polite"
          aria-label={`Display: program 64, verb ${vn.verb.trim() || "blank"}, noun ${vn.noun.trim() || "blank"}${shown ? `, register 1 ${regs[0]}` : ""}`}>
          <div className="seg-row">
            <span className={`comp-acty${state.phase === "review" ? " on" : ""}`}>COMP<br />ACTY</span>
            <span className="seg-box"><small>PROG</small><b>64</b></span>
          </div>
          <div className="seg-row">
            <span className="seg-box"><small>VERB</small><b>{vn.verb}</b></span>
            <span className="seg-box"><small>NOUN</small><b>{vn.noun}</b></span>
          </div>
          {regs.map((v, i) => <p key={i} className="seg-reg">{v || "\u00a0"}</p>)}
        </div>
      </div>
      <div className="dsky-keys" role="group" aria-label="DSKY keypad">
        {KEY_ROWS.flat().map((k, i) =>
          k === null ? <span key={i} aria-hidden="true" /> : (
            <button key={i} type="button" className={`dkey${/^[0-9]$/.test(k) ? " num" : ""}`} aria-label={KEY_NAME[k] ? `${k}, ${KEY_NAME[k]}` : undefined} onClick={() => onKey(k)}>
              {k === "KEY REL" ? <>KEY<br />REL</> : k}
            </button>
          ),
        )}
      </div>
      {!restart && r.stage !== "shown" && (
        <p className="dsky-hint" aria-live="polite">
          {r.error
            ? <><b>OPR ERR:</b> that entry was not VERB 05 NOUN 09. Start again with VERB.</>
            : r.stage === "verb" ? <>Verb {r.verb || "_ _"}: now type <b>{r.verb.length < 2 ? "0 5" : "NOUN"}</b>.</>
            : r.stage === "noun" ? <>Noun {r.noun || "_ _"}: now type <b>{r.noun.length < 2 ? "0 9" : "ENTR"}</b>.</>
            : <>Read the alarm: <b>VERB 0 5 · NOUN 0 9 · ENTR</b>.</>}
          {" "}<span className="note">Keyboard: V 0 5 N 0 9 Enter.</span>
        </p>
      )}
      {shown && r.prog && <p className="dsky-hint note">RSET turns the PROG light off.</p>}
    </section>
  );
}
