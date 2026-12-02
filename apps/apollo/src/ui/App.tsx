import { useEffect, useMemo, useRef, useState } from "react";
import { fromKeyboard } from "../desk/keypad.js";
import shiftJson from "../../shifts/shift-01.json";
import { fiveDigits } from "../desk/alarms.js";
import { summarize } from "../desk/desk.js";
import { parseShift } from "../desk/shift.js";
import { Grid } from "./Grid.js";
import { Bottom, Header, TopStrip } from "./Panels.js";
import { fmtClock } from "./format.js";
import { beep } from "./sound.js";
import { useDesk } from "./useDesk.js";

const shift = parseShift(shiftJson);

export function App() {
  const { state, send } = useDesk(shift);
  const [sound, setSound] = useState(false);
  const openBtn = useRef<HTMLElement | null>(null);
  const [bookTab, setBookTab] = useState<"sheet" | "bulletins">("sheet");
  const play = (k: "key" | "alarm" | "file") => sound && beep(k);

  // A new record arriving is announced and (if sound is on) beeped.
  useEffect(() => {
    if (state.phase === "review" && sound) beep("alarm");
  }, [state.index, state.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (tab: "sheet" | "bulletins" = "sheet") => {
    openBtn.current = document.activeElement as HTMLElement;
    setBookTab(tab);
    send({ type: "OPEN_RULEBOOK" });
  };
  const close = () => {
    send({ type: "CLOSE_RULEBOOK" });
    setTimeout(() => openBtn.current?.focus(), 0);
  };

  // Keyboard shortcuts. They never fire while typing in a field.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "SELECT" || el.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (state.phase !== "review") return;
      if (state.restart) {
        // During a restart the physical keyboard drives the keypad.
        const key = fromKeyboard(e);
        if (key && el.tagName !== "BUTTON") {
          e.preventDefault();
          play("key");
          send({ type: "KEY", key });
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "escape" && state.rulebookOpen) return close();
      if (k === "l") return state.rulebookOpen ? close() : open("sheet");
      if (k === "b") return open("bulletins");
      if (state.rulebookOpen) return;
      if (k === "g") send({ type: "SELECT", verdict: state.selected === "GO" ? null : "GO" });
      if (k === "a") send({ type: "SELECT", verdict: state.selected === "ABORT" ? null : "ABORT" });
      if (k === "enter" && el.tagName !== "BUTTON" && state.selected) {
        play("file");
        send({ type: "SIGN" });
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  const status = state.phase === "review" ? "SHIFT IN PROGRESS" : state.phase === "intro" ? "BRIEFING" : "SHIFT ENDED";
  const summary = useMemo(() => summarize(state), [state]);

  return (
    <div className="desk">
      <Header status={status} />

      {state.phase === "intro" && (
        <section className="card intro" aria-labelledby="intro-title">
          <h2 id="intro-title">Training shift. Console 01.</h2>
          <p>You are a flight controller during a lunar descent. Alarm records arrive one at a time. For each one:</p>
          <ol>
            <li><b>Inspect</b> the record and its attached evidence.</li>
            <li><b>Consult</b> the rulebook, and run the checks you think are worth their propellant.</li>
            <li><b>Select</b> GO or ABORT. You can change your mind.</li>
            <li><b>Sign &amp; file.</b> You cannot take it back.</li>
          </ol>
          <p>The clock runs and propellant drains the whole time, including while you read the rulebook.</p>
          <p className="note">
            The alarm codes, names and source lines are real, from NASA&rsquo;s 1969 Luminary 099 source. The rules, telemetry, checks and radio text are written for this game.
            The real landing had five alarms. These {shift.records.length} records are a training shift, not the real landing.
          </p>
          <button type="button" className="sign-btn start" onClick={() => send({ type: "START" })} autoFocus>START SHIFT</button>
        </section>
      )}

      {state.phase === "review" && (
        <>
          <TopStrip shift={shift} state={state} />
          <Grid
            shift={shift}
            state={state}
            sound={sound}
            onSound={() => setSound(!sound)}
            onOpen={open}
            bookTab={bookTab}
            onKey={(key) => { play("key"); send({ type: "KEY", key }); }}
            onClose={close}
            onCheck={(name) => { play("key"); send({ type: "CHECK", name }); }}
            onFinding={(finding) => send({ type: "FINDING", finding })}
          />
          <Bottom shift={shift} state={state} onSelect={(verdict) => { play("key"); send({ type: "SELECT", verdict }); }} onSign={() => { play("file"); send({ type: "SIGN" }); }} />
        </>
      )}

      {state.phase === "ended" && (
        <section className="card end" aria-labelledby="end-title">
          <h2 id="end-title">
            {state.endedBy === "fuel" ? "Out of propellant." : state.endedBy === "citations" ? "Fifth procedure citation. Shift ended." : "Shift complete."}
          </h2>
          <ul className="stats">
            <li><b>{summary.calls}</b> calls made ({summary.goCalls} GO, {summary.abortCalls} ABORT)</li>
            <li><b>{summary.supported}</b> supported by the rules in force</li>
            <li><b>{summary.citations}</b> procedure citations</li>
            <li><b>{fmtClock(summary.seconds)}</b> at the desk</li>
            <li><b>{summary.fuelLeft} s</b> propellant left</li>
          </ul>
          <ol className="end-log">
            {state.filed.map((f, i) => (
              <li key={f.recordId}>
                {String(i + 1).padStart(2, "0")} · {fiveDigits(f.code)} · filed {f.verdict} · {f.supported ? "supported" : `cited (rules supported ${f.expected})`}
              </li>
            ))}
          </ol>
          <button type="button" className="sign-btn start" onClick={() => location.reload()}>PLAY AGAIN</button>
        </section>
      )}

      <p className="legal">AUTHORED SCENARIO · ILLUSTRATIVE TELEMETRY · NOT AFFILIATED WITH NASA</p>
    </div>
  );
}
