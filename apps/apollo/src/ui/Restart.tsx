import { fiveDigits } from "../desk/alarms.js";
import type { DeskState } from "../desk/desk.js";
import { KEYS, lcdLine, REQUIRED_PROGRAM, REQUIRED_VERB, type Key } from "../desk/keypad.js";
import type { Shift } from "../desk/types.js";
import { APOLLO_REPO } from "./Panels.js";
import { fmtClock } from "./format.js";

/** The dark RESTART screen with the keypad. It replaces the alarm record while a restart is in progress. */
export function RestartScreen({ shift, state, onKey }: { shift: Shift; state: DeskState; onKey: (k: Key) => void }) {
  const record = shift.records[state.index]!;
  const r = state.restart!;
  const href = `${APOLLO_REPO}/blob/${shift.apolloCommit}/Luminary099/${record.source.file}#L${record.source.line}`;
  return (
    <article className="restart" aria-labelledby="restart-title">
      <span className="tape" aria-hidden="true" />
      <p className="paper-head"><span>GUIDANCE COMPUTER / ALARM RECORD</span><span>LM · LUMINARY 099</span></p>
      <p className={`restart-clock ${r.late ? "late" : ""}`} aria-hidden="true">
        {r.late ? "WINDOW MISSED" : `RE-ENTRY WINDOW ${Math.max(0, Math.ceil(r.deadline - state.now))} s`}
      </p>
      <h2 id="restart-title" className="restart-title">RESTART</h2>
      <p className="restart-sub">PROGRAM INTERRUPTED. RE-ENTER THE PHASE.</p>
      <p className="meta">
        <span>ALARM <b>{fiveDigits(record.code)}</b></span>
        <span>SET BY <b>{record.setBy}</b></span>
        <span>SOURCE MARK <b>{record.mark || "none"}</b></span>
        <span>ARRIVED <b>{fmtClock(record.arrivesAt)}</b></span>
      </p>
      <div className="dsky">
        <p className="label">DSKY / PROGRAM ENTRY</p>
        <p className={`dsky-lcd ${r.keypad.error ? "err" : r.keypad.stage === "accepted" ? "ok" : ""}`} role="status" aria-label={`Display: ${lcdLine(r.keypad)}`}>
          {lcdLine(r.keypad)}
        </p>
        <div className="keys" role="group" aria-label="Keypad">
          {KEYS.map((k) => (
            <button key={k} type="button" className={`key kp ${k === "ENTR" ? "key-enter" : ""}`} onClick={() => onKey(k)}>{k}</button>
          ))}
        </div>
        {r.keypad.help && <p className="dsky-help">VERB → {REQUIRED_VERB} → ENTR, then {REQUIRED_PROGRAM} → ENTR.</p>}
      </div>
      <p className="paper-foot dark">
        <span>APOLLO-11 / {shift.apolloCommit}<br />Luminary099 · {record.source.file} · line {record.source.line}</span>
        <a href={href} target="_blank" rel="noreferrer">VIEW SOURCE ↗</a>
      </p>
    </article>
  );
}

/** The right-hand note while a restart is in progress. */
export function RestartNote({ shift, state }: { shift: Shift; state: DeskState }) {
  const r = state.restart!;
  const left = Math.max(0, Math.ceil(r.deadline - state.now));
  return (
    <div className={`restart-note ${r.late ? "late" : ""}`}>
      {r.late ? (
        <>
          <p className="label">WINDOW MISSED</p>
          <p>One procedure citation issued. The keypad stays open. Re-enter the program to continue.</p>
        </>
      ) : (
        <p className="restart-count" role="timer" aria-label={`${left} seconds left to re-enter`}>{left} s <span>RE-ENTRY WINDOW</span></p>
      )}
      <p>Use the keypad to restore the authored training program.</p>
      <p className="steps-box">VERB → {REQUIRED_VERB} → ENTR<br />{REQUIRED_PROGRAM} → ENTR</p>
      <p>No clipboard auto-fill.<br />No GO / ABORT during re-entry.</p>
      <p>Fuel remains visible.</p>
      <p className="note">Authored training procedure. The window is {shift.restartWindow} s.</p>
    </div>
  );
}
