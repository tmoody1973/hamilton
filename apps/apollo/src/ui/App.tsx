import { useEffect, useRef, useState } from "react";
import { fromKeyboard } from "../desk/keypad.js";
import shiftJson from "../../shifts/shift-01.json";
import { fiveDigits } from "../desk/alarms.js";
import { EndScreen } from "./End.js";
import { parseShift } from "../desk/shift.js";
import { Grid } from "./Grid.js";
import { Bottom, Header, TopStrip } from "./Panels.js";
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
    // Return focus to what opened the book. If that element left the page, use the review desk.
    setTimeout(() => {
      const opener = openBtn.current;
      (opener?.isConnected ? opener : document.getElementById("review-desk"))?.focus();
    }, 0);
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

  const record = shift.records[Math.min(state.index, shift.records.length - 1)]!;

  // What a screen reader hears when a record arrives or a restart begins. The countdown is not announced every second.
  const bulletinNow = shift.bulletins.find((b) => b.effectiveAt <= record.arrivesAt && (state.index === 0 || shift.records[state.index - 1]!.arrivesAt < b.effectiveAt));
  const announcement =
    state.phase !== "review"
      ? ""
      : `Case ${state.index + 1} of ${shift.records.length}. Alarm ${fiveDigits(record.code)}, ${record.name}.` +
        (bulletinNow ? ` Bulletin ${bulletinNow.id}, ${bulletinNow.title}, is now in force.` : "") +
        (state.restart ? ` Restart. Re-enter the program within ${shift.restartWindow} seconds: verb 3 7 enter, 6 5 enter. The keyboard works: press V, then the digits, then Enter.` : "");

  // Move focus to the new record so keyboard users start at its top.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (state.phase === "review") document.getElementById("review-desk")?.focus();
  }, [state.index, state.phase]);

  const status = state.phase === "review" ? "SHIFT IN PROGRESS" : state.phase === "intro" ? "BRIEFING" : "SHIFT ENDED";

  return (
    <div className="desk">
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      <Header status={status} />
      <main id="main" tabIndex={-1}>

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

      {state.phase === "ended" && <EndScreen shift={shift} state={state} onAgain={() => location.reload()} />}

      </main>
      <footer className="legal">AUTHORED SCENARIO · ILLUSTRATIVE TELEMETRY · NOT AFFILIATED WITH NASA</footer>
    </div>
  );
}
