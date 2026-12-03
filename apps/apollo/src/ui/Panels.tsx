import { useState } from "react";
import { fiveDigits, levelOf, referenceRow, rulebookDefinitions } from "../desk/alarms.js";
import { clockSeconds, type DeskState } from "../desk/desk.js";
import { evaluate, rulesInForce, secondsSinceSameCode } from "../desk/rules.js";
import { CHECK_NAMES, FINDINGS, type CheckName, type Finding, type Shift, type ShiftRecord, type Verdict } from "../desk/types.js";
import { fmtClock, fmtNumber, fmtSigned } from "./format.js";
import { RestartNote } from "./Restart.js";
import { Dsky } from "./Dsky.js";
import { CLIPS, CLIP_CREDIT, playClip, realClipFor } from "./clips.js";
import type { Key } from "../desk/keypad.js";
import { PLAIN_ALARM, PLAIN_CHECK, PLAIN_LEVEL, PLAIN_MARK, PLAIN_SET_BY, quickRules } from "../desk/plain.js";

export const APOLLO_REPO = "https://github.com/chrislgarry/apollo-11";

export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="5" y="5" width="38" height="38" rx="9" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M3 41 L45 7" stroke="currentColor" strokeWidth="2" />
      <text x="24" y="31" textAnchor="middle" fontSize="20" fontWeight="800" fill="currentColor" fontFamily="ui-monospace, Menlo, monospace">H</text>
    </svg>
  );
}

export function Header({ status }: { status: string }) {
  return (
    <header className="head">
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          (document.getElementById("review-desk") ?? document.getElementById("main"))?.focus();
        }}
      >
        Skip to the main content
      </a>
      <div className="brand">
        <Logo />
        <div>
          <h1>HAMILTON</h1>
          <p className="sub">1202: GO / THE MISSION DESK</p>
        </div>
      </div>
      <nav className="site-nav" aria-label="Pages">
        <a href="#/">Home</a>
        <a href="#/desk">Play</a>
        <a href="./board/">Job board</a>
        <a href="#/referee">Referee</a>
        <a href="#/use">Use it</a>
        <a href="#/about">About</a>
      </nav>
      <p className="head-status">
        <span>APOLLO 11 · LUNAR DESCENT</span>
        <span><i className={`dot ${status === "SHIFT IN PROGRESS" ? "dot-on" : ""}`} aria-hidden="true" /> {status}</span>
        <span>CONSOLE 01</span>
      </p>
    </header>
  );
}

export function TopStrip({ shift, state }: { shift: Shift; state: DeskState }) {
  const record = shift.records[state.index]!;
  const clock = clockSeconds(shift, state);
  const [b1, b2] = shift.bingo;
  const pct = Math.max(0, Math.min(100, (state.fuel / shift.fuelStart) * 100));
  const bingo = state.fuel <= b2 ? "bingo-final" : state.fuel <= b1 ? "bingo-warn" : "";
  return (
    <section className="strip" aria-label="Mission status">
      <div className="strip-prog">
        <p className="label">ACTIVE GUIDANCE PROGRAM</p>
        <p className="prog"><i className="dot dot-on" aria-hidden="true" /> P64 / APPROACH</p>
        <p className="note">Illustrative mission telemetry</p>
      </div>
      <div className="lcd-box">
        <p className="label">DESCENT / ELAPSED</p>
        <p className="lcd" aria-label={`Descent elapsed ${fmtClock(clock)}`}>{fmtClock(clock)}</p>
      </div>
      <div className="lcd-box lcd-box-sm">
        <p className="label">STEERING (GUIDANCE)</p>
        <p className="lcd-text">{state.restart ? "RE-ENTRY" : record.telemetry.guidanceLabel} <i className={`dot ${record.evidence.guidance === "LOST" && !state.restart ? "dot-bad" : "dot-on"}`} aria-hidden="true" /></p>
      </div>
      <div className={`lcd-box fuel ${bingo}`}>
        <p className="label">FUEL LEFT</p>
        <p className="lcd" role="timer" aria-label={`Fuel left ${Math.ceil(state.fuel)} seconds`}>
          {Math.ceil(state.fuel)} <small>s</small>
        </p>
        <div className="bar" aria-hidden="true">
          <div className="bar-fill" style={{ width: `${pct}%` }} />
          <span className="bar-mark" style={{ left: `${(b1 / shift.fuelStart) * 100}%` }} />
          <span className="bar-mark" style={{ left: `${(b2 / shift.fuelStart) * 100}%` }} />
        </div>
        <p className="bingo-note">SECONDS OF FUEL · LOW-FUEL MARKS AT {b1} s AND {b2} s{state.fuel <= b2 ? " · VERY LOW" : state.fuel <= b1 ? " · LOW" : ""}</p>
      </div>
    </section>
  );
}

export function Instruments({ shift, state, sound, onSound, onKey }: { shift: Shift; state: DeskState; sound: boolean; onSound: () => void; onKey?: (k: Key) => void }) {
  const record = shift.records[state.index]!;
  const t = record.telemetry;
  const prevIdx = (() => {
    for (let i = state.index - 1; i >= 0; i--) if (shift.records[i]!.code === record.code) return i;
    return -1;
  })();
  const prev = prevIdx >= 0 ? shift.records[prevIdx]! : null;
  const prevFiled = prev ? state.filed.find((f) => f.recordId === prev.id) : null;
  const gap = secondsSinceSameCode(shift, state.index);
  const continuity = evaluate(shift, state.index).needsReentry;
  return (
    <aside className="panel instruments" aria-label="Instruments">
      <h2 className="panel-title">01 / DSKY AND INSTRUMENTS</h2>
      <Dsky shift={shift} state={state} onKey={onKey ?? (() => {})} />
      <dl className="gauges">
        <div><dt>ALTITUDE</dt><dd>{fmtNumber(t.altitude)} <small>FT</small></dd></div>
        <div><dt>DESCENT</dt><dd>{fmtSigned(t.descent)} <small>FT/S</small></dd></div>
        <div><dt>VELOCITY</dt><dd>{t.velocity} <small>FT/S</small></dd></div>
        <div className="gauge-row"><dt>RADAR</dt><dd>{t.radar} <i className="dot dot-on" aria-hidden="true" /></dd></div>
      </dl>
      <h3 className="label">PREVIOUS SAME-CODE RECORD</h3>
      <div className="prev">
        {prev ? (
          <>
            <p className="label">{fiveDigits(prev.code)} / FILED {prevFiled?.verdict ?? "—"}</p>
            <p className="prev-time">{fmtClock(prev.arrivesAt)}</p>
            <p>{gap !== null && gap <= 20 ? `Same code ${gap} seconds earlier.` : "Compare arrival times."}</p>
            <p>{continuity ? "Authored continuity rule applies." : "No recommendation supplied."}</p>
          </>
        ) : (
          <p>No earlier record with this code.</p>
        )}
      </div>
      <h3 className="label voice-title">VOICE LOOP / CAPCOM</h3>
      {(() => {
        const real = realClipFor(record.code);
        if (!real || state.readout.stage !== "shown") {
          return (
            <blockquote className="radio">
              &ldquo;{record.radio}&rdquo;
              <footer>{real ? "Authored radio text · read the alarm to hear the real 1969 call" : "Authored radio text (no recording: this alarm did not sound on Apollo 11)"}</footer>
            </blockquote>
          );
        }
        const c = CLIPS[real];
        return (
          <blockquote className="radio radio-real">
            {c.lines.map((l, i) => <p key={i}><b>{l.who}:</b> &ldquo;{l.said}&rdquo;</p>)}
            <footer>
              Real Apollo 11 recording, mission time {c.get}.{" "}
              <button type="button" className="linkish" onClick={() => playClip(real)}>▶ Play</button>
              <span className="note"> {CLIP_CREDIT}</span>
            </footer>
          </blockquote>
        );
      })()}
      <div className="voice">
        <button type="button" className="key key-sm" aria-pressed={sound} onClick={onSound} aria-label={sound ? "Sound is on. Turn sound off" : "Sound is off. Turn sound on"}>
          {sound ? "◖)))" : "◖"}
        </button>
        <p className="label">SOUND<br /><span className="note">{sound ? "On: tones and real Apollo 11 audio" : "Off · turn on for tones and real Apollo 11 audio"} · captions always on</span></p>
      </div>
    </aside>
  );
}

export function AlarmRecord({ shift, state }: { shift: Shift; state: DeskState }) {
  const record = shift.records[state.index]!;
  const gap = secondsSinceSameCode(shift, state.index);
  const href = `${APOLLO_REPO}/blob/${shift.apolloCommit}/Luminary099/${record.source.file}#L${record.source.line}`;
  if (state.readout.stage !== "shown") {
    return (
      <article className="paper paper-covered" aria-labelledby="read-title" data-coach="record">
        <span className="tape" aria-hidden="true" />
        <p className="paper-head"><span>GUIDANCE COMPUTER / ALARM RECORD</span><span>LM · LUMINARY 099</span></p>
        <p className="covered-lamp" aria-hidden="true">PROG</p>
        <h2 id="read-title" className="alarm-name">The PROG light is on. An alarm came in.</h2>
        <p className="plain">The computer does not show which alarm by itself. Read it the way the Apollo crew did: on the DSKY, press <b>VERB 0 5</b>, <b>NOUN 0 9</b>, <b>ENTR</b>.</p>
        <p className="note">On a keyboard: type V 0 5 N 0 9, then Enter. VERB 05 means &ldquo;show three numbers&rdquo; and NOUN 09 means &ldquo;alarm codes&rdquo; (1969 source, ASSEMBLY_AND_OPERATION_INFORMATION.agc lines 170 and 295). The fuel keeps draining while you read.</p>
      </article>
    );
  }
  return (
    <article className="paper" aria-labelledby="alarm-code" data-coach="record">
      <span className="tape" aria-hidden="true" />
      <p className="paper-head"><span>GUIDANCE COMPUTER / ALARM RECORD</span><span>LM · LUMINARY 099</span></p>
      <p id="alarm-code" className="code">{fiveDigits(record.code)}</p>
      <h2 className="alarm-name">{record.name}</h2>
      <p className="plain"><b>In plain words:</b> {PLAIN_ALARM[record.code]}</p>
      <p className={`plain-level lvl-line-${levelOf(record.code)}`}><b>Level: {levelOf(record.code)}.</b> {PLAIN_LEVEL[levelOf(record.code)]}</p>
      <p className="meta">
        <span>SET BY <b>{record.setBy}</b></span>
        <span>SOURCE MARK <b>{record.mark || "none"}</b></span>
        <span>ARRIVED <b>{fmtClock(record.arrivesAt)}</b></span>
      </p>
      <p className="note meta-plain">Raised by {PLAIN_SET_BY[record.setBy] ?? record.setBy}. Mark: {PLAIN_MARK[record.mark]}.</p>
      <h3 className="label evidence-title">ATTACHED EVIDENCE / COMPARE BEFORE FILING</h3>
      <ol className="evidence" data-coach="evidence">
        <li><span>01</span> <span>{gap === null ? "FIRST ARRIVAL OF THIS CODE IN THIS SHIFT" : `REPEAT ${gap} SECONDS AFTER THE LAST ONE`}<small className="ev-plain">{gap === null ? "This alarm has not shown up before in this shift." : "The same alarm came back. Compare how soon."}</small></span></li>
        <li className={record.evidence.guidance === "LOST" ? "ev-bad" : ""}><span>02</span> <span>GUIDANCE: {record.evidence.guidance === "FLYING" ? "STILL FLYING" : "LOST"}<small className="ev-plain">{record.evidence.guidance === "FLYING" ? "The computer is still steering the lander. The most important job survived." : "The computer is no longer steering the lander."}</small></span></li>
      </ol>
      <p className="paper-foot">
        <span>
          APOLLO-11 / {shift.apolloCommit}
          <br />
          Luminary099 · {record.source.file} · line {record.source.line}
        </span>
        <a href={href} target="_blank" rel="noreferrer">VIEW SOURCE ↗</a>
      </p>
    </article>
  );
}

export function Checks({ record, state, onCheck, cost }: { record: ShiftRecord; state: DeskState; onCheck: (n: CheckName) => void; cost: number }) {
  return (
    <div className="checks" role="group" aria-label="Checks" data-coach="checks">
      {CHECK_NAMES.map((name) => {
        const avail = record.checks[name] !== null;
        const result = state.revealed[name];
        return (
          <div key={name} className="check">
            <button
              type="button"
              className="key"
              disabled={!avail || !!result}
              onClick={() => onCheck(name)}
              aria-describedby={`check-${name}`}
            >
              <i className={`dot ${result ? (result.status === "AGREES" ? "dot-good" : "dot-bad") : ""}`} aria-hidden="true" /> {name}
            </button>
            <p id={`check-${name}`} aria-live="polite" className={`check-note ${result ? (result.status === "AGREES" ? "good" : "bad") : ""}`}>
              {!avail ? "NOT AVAILABLE" : result ? `${result.status === "AGREES" ? "✓ AGREES" : "✗ DISAGREES"} · ${result.text}` : `${PLAIN_CHECK[name]} · costs ${cost} s of fuel`}
            </p>
          </div>
        );
      })}
    </div>
  );
}

const FINDING_LABEL: Record<Finding, string> = { CONSISTENT: "CONSISTENT", INCONSISTENT: "INCONSISTENT", UNSURE: "UNSURE" };

export function FindingSelect({ value, onChange }: { value: Finding | null; onChange: (f: Finding | null) => void }) {
  return (
    <div className="finding">
      <label htmlFor="finding">YOUR FINDING (OPTIONAL)<br /><span className="note">Do the clues agree with each other? Saved in your log. Not scored.</span></label>
      <select id="finding" value={value ?? ""} onChange={(e) => onChange((e.target.value || null) as Finding | null)}>
        <option value="">CHOOSE…</option>
        {FINDINGS.map((f) => <option key={f} value={f}>{FINDING_LABEL[f]}</option>)}
      </select>
    </div>
  );
}

export function Notes({ shift, state, onOpen }: { shift: Shift; state: DeskState; onOpen: (tab?: "sheet" | "bulletins") => void }) {
  const record = shift.records[state.index]!;
  const issued = shift.bulletins.filter((b) => b.effectiveAt <= record.arrivesAt);
  const latest = issued[issued.length - 1];
  const prevArrival = state.index > 0 ? shift.records[state.index - 1]!.arrivesAt : -1;
  const isNew = !!latest && prevArrival < latest.effectiveAt;
  const locked = !!state.restart;
  return (
    <aside className="panel notes" aria-label="Operating notes">
      <h2 className="panel-title">03 / OPERATING NOTES</h2>
      {!locked && (
        <section className="quick" aria-labelledby="quick-title" data-coach="rules">
          <h3 id="quick-title" className="label">QUICK RULES / HOW TO DECIDE</h3>
          <ol>
            {quickRules(shift, record).map((r) => <li key={r.id}>{r.text}</li>)}
            <li className="quick-go"><b>Otherwise: call GO.</b></li>
          </ol>
          <p className="note">Same rules the scoring uses. The rulebook has the full text.</p>
        </section>
      )}
      <div className="folder">
        <p className="label">FLIGHT DIRECTOR / DESK COPY</p>
        <h3>THE RULEBOOK</h3>
        <p>What each alarm means.<br />The full mission rules.<br />Open it any time.</p>
        <button type="button" className="key key-wide" onClick={() => onOpen("sheet")} disabled={locked} aria-keyshortcuts="L">OPEN RULEBOOK <kbd>[L]</kbd></button>
        <p className="label">{locked ? "CLOSED DURING RE-ENTRY" : "COVERS EVIDENCE WHILE OPEN"}</p>
      </div>
      {locked && <RestartNote shift={shift} state={state} />}
      {!locked && latest && (
        <div className="bulletin">
          <p className="label"><i className="dot dot-on" aria-hidden="true" /> BULLETIN {latest.id} {isNew && <b className="new">NEW</b>} <span className="right">{fmtClock(latest.effectiveAt)}</span></p>
          <h3>{latest.title}</h3>
          <p>New procedure received.<br />Compare repeat-alarm timing.</p>
          <button type="button" className="key key-wide" onClick={() => onOpen("bulletins")} aria-keyshortcuts="B">READ BULLETIN <kbd>[B]</kbd></button>
        </div>
      )}
      <p className="note foot">Facts come from the source.<br />Decisions follow authored rules.<br />Your signature owns the call.</p>
    </aside>
  );
}

export function Rulebook({ shift, state, onClose, initialTab = "sheet" }: { shift: Shift; state: DeskState; onClose: () => void; initialTab?: "sheet" | "bulletins" }) {
  const record = shift.records[state.index]!;
  const [tab, setTab] = useState<"sheet" | "bulletins">(initialTab);
  const inForce = rulesInForce(shift, record);
  const issued = shift.bulletins.filter((b) => b.effectiveAt <= record.arrivesAt);
  return (
    <section className="book" role="dialog" aria-modal="false" aria-labelledby="book-title">
      <div className="book-top">
        <h2 id="book-title">OPERATING NOTES / MISSION RULES</h2>
        <button type="button" className="key key-sm" onClick={onClose} aria-label="Close rulebook" autoFocus>×</button>
      </div>
      <p className="note">Consulting for case {String(state.index + 1).padStart(2, "0")} · alarm {fiveDigits(record.code)}. The evidence is covered while the book is open. The instruments and the fuel stay visible, and the fuel keeps draining.</p>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "sheet"} className={tab === "sheet" ? "tab on" : "tab"} onClick={() => setTab("sheet")}>SHEET</button>
        <button type="button" role="tab" aria-selected={tab === "bulletins"} className={tab === "bulletins" ? "tab on" : "tab"} onClick={() => setTab("bulletins")}>BULLETINS</button>
      </div>
      {tab === "sheet" ? (
        <div role="tabpanel">
          <h3 className="label">ALARM DEFINITIONS</h3>
          <p className="note">From the HAMILTON alarm reference. 1969 meanings are from the Luminary 099 alarm list.</p>
          <table className="defs">
            <thead>
              <tr><th>CODE</th><th>1969 MEANING</th><th>IN PLAIN WORDS (FOR AI AGENTS)</th><th>LEVEL</th><th>WHAT TO DO</th></tr>
            </thead>
            <tbody>
              {rulebookDefinitions(shift.rulebookCodes).map((d) => (
                <tr key={d.code} className={d.code === record.code ? "here" : ""}>
                  <td className="mono">{fiveDigits(d.code)}</td>
                  <td>{d.meaning1969}</td>
                  <td>{d.meaningHamilton}</td>
                  <td><span className={`lvl lvl-${d.level}`}>{d.level}</span></td>
                  <td>{d.whatToDo}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 className="label">MISSION RULES IN FORCE</h3>
          <ul className="rules">
            {inForce.filter((r) => !shift.bulletins.some((b) => b.id === r.id)).map((r) => (
              <li key={r.id}><b>{r.id} / {r.title}</b> {r.text}</li>
            ))}
          </ul>
          <p className="note">Authored training rules. They are not Apollo flight rules.</p>
        </div>
      ) : (
        <div role="tabpanel">
          {issued.length === 0 ? (
            <p>No bulletins have been issued yet.</p>
          ) : (
            issued.map((b) => (
              <div key={b.id} className="bull">
                <p className="tag">{b.id} / EFFECTIVE {fmtClock(b.effectiveAt)}</p>
                <h3>{b.title}</h3>
                {b.lead ? <p>{b.lead}</p> : <p>{b.text}</p>}
                {b.box && <p className="bull-box">{b.box.map((l) => <span key={l}>{l}</span>)}</p>}
                {b.tail && <p>{b.tail}</p>}
                <p className="note">Authored training rule. Its thresholds are not an AGC setting or a reconstructed Apollo flight rule.</p>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}

export function Bottom({
  shift, state, onSelect, onSign,
}: { shift: Shift; state: DeskState; onSelect: (v: Verdict | null) => void; onSign: () => void }) {
  const [log, setLog] = useState(false);
  const total = shift.records.length;
  const last = state.filed[state.filed.length - 1];
  const lastCitation = state.citations[state.citations.length - 1];
  return (
    <footer className="bottom">
      <div className="filed">
        <p className="label">FILED RECORDS</p>
        <p className="count" aria-live="polite">{String(state.filed.length).padStart(2, "0")} / {String(total).padStart(2, "0")}</p>
        {state.restart && (
          <p className="last restart-flag" role="status">PROGRAM RE-ENTRY ACTIVE<br />Verdict controls disabled.</p>
        )}
        {!state.restart && last && (
          <p className={`last ${last.supported ? "good" : "bad"}`} role="status">
            {last.supported
              ? `Filed ${last.verdict} on ${fiveDigits(last.code)}. The rules supported it.`
              : `Procedure citation. ${lastCitation?.text ?? ""}`}
          </p>
        )}
      </div>
      <div className="verdict" data-coach="verdict">
        <p className="label" id="verdict-label">SELECT VERDICT / {state.readout.stage !== "shown" && !state.restart ? "READ THE ALARM FIRST" : state.selected ? `${state.selected} SELECTED` : "NOT YET FILED"}</p>
        <div className="seg" role="group" aria-labelledby="verdict-label">
          {(["GO", "ABORT"] as const).map((v) => (
            <button key={v} type="button" className={`seg-btn ${state.selected === v ? "on" : ""}`} aria-pressed={state.selected === v} disabled={state.rulebookOpen || !!state.restart || state.readout.stage !== "shown"} onClick={() => onSelect(state.selected === v ? null : v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="sign" data-coach="sign">
        <button type="button" className="sign-btn" disabled={state.selected === null || state.rulebookOpen || !!state.restart} onClick={onSign}>SIGN &amp; FILE ↵</button>
        <p className="note">Selection is reversible. Filing is not.</p>
      </div>
      <div className="cites">
        <p className="label">PROCEDURE CITATIONS</p>
        <p className="rings" aria-hidden="true">
          {Array.from({ length: shift.maxCitations }, (_, i) => <i key={i} className={`ring ${i < state.citations.length ? "ring-on" : ""}`} />)}
        </p>
        <p className="label">
          {state.citations.length} ISSUED ·{" "}
          <button type="button" className="linkish" onClick={() => setLog(!log)} aria-expanded={log}>VIEW LOG ↗</button>
        </p>
      </div>
      {log && (
        <ul className="logbox" aria-label="Citation and filing log">
          {state.filed.length === 0 && <li>Nothing filed yet.</li>}
          {state.filed.map((f, i) => (
            <li key={f.recordId}>
              {String(i + 1).padStart(2, "0")} · {fiveDigits(f.code)} · {f.verdict} · {f.supported ? "supported" : "CITED"}
              {f.finding ? ` · finding ${f.finding.toLowerCase()}` : ""}
            </li>
          ))}
          {state.citations.map((c, i) => <li key={`c${i}`} className="bad">Citation {i + 1}: {c.text}</li>)}
        </ul>
      )}
    </footer>
  );
}

export { evaluate, levelOf, referenceRow };
