import { useEffect, useRef, useState } from "react";
import { fromKeyboard } from "../desk/keypad.js";
import shiftJson from "../../shifts/shift-01.json";
import { fiveDigits } from "../desk/alarms.js";
import { EndScreen } from "./End.js";
import { parseShift } from "../desk/shift.js";
import { Grid } from "./Grid.js";
import { Bottom, Header, TopStrip } from "./Panels.js";
import { beep } from "./sound.js";
import { ClipCaption } from "./ClipCaption.js";
import { playClip, realClipFor, setSoundPref, soundPref } from "./clips.js";
import { useDesk } from "./useDesk.js";
import { COACH_STEPS, coachHint, coachIndex, practiceShift } from "../desk/coach.js";
import { HowItWorks } from "./HowItWorks.js";
import type { DeskState } from "../desk/desk.js";
import type { Shift } from "../desk/types.js";
import type { ReactNode } from "react";

export const SHIFT = parseShift(shiftJson);
export const PRACTICE = practiceShift(SHIFT);

/** The whole game: how-it-works cards, a coached practice alarm, then the real shift. `?play` goes straight to the shift. */
export function App() {
  const skip = typeof location !== "undefined" && new URLSearchParams(location.search).has("play");
  const [stage, setStage] = useState<"cards" | "practice" | "shift">(skip ? "shift" : "cards");
  if (stage === "cards") return <Shell><HowItWorks onDone={() => setStage("practice")} onSkip={() => setStage("shift")} /></Shell>;
  if (stage === "practice") return <Desk key="practice" shift={PRACTICE} practice autoStart onPracticeDone={() => setStage("shift")} />;
  return <Desk key="shift" shift={SHIFT} autoStart={stage === "shift" && !skip} />;
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="desk">
      <Header status="BRIEFING" />
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="legal">AUTHORED SCENARIO · ILLUSTRATIVE TELEMETRY · NOT AFFILIATED WITH NASA</footer>
    </div>
  );
}

function Coach({ state, step, onNext, onSkip }: { state: DeskState; step: number; onNext: () => void; onSkip: () => void }) {
  const s = COACH_STEPS[step]!;
  const hint = coachHint(state);
  return (
    <section className="coach" aria-labelledby="coach-title">
      <p className="label">PRACTICE · STEP {step + 1} OF {COACH_STEPS.length} · THE FUEL IS PAUSED</p>
      <h2 id="coach-title">{s.title}</h2>
      <p aria-live="polite">{hint ?? s.text}</p>
      <p className="coach-buttons">
        {s.doneWhen ? <span className="note">Do it on the desk below. The coach moves on by itself.</span> : <button type="button" className="key key-next" onClick={onNext}>NEXT →</button>}
        <button type="button" className="linkish" onClick={onSkip}>Skip practice</button>
      </p>
    </section>
  );
}

function PracticeDone({ state, onStart }: { state: DeskState; onStart: () => void }) {
  const f = state.filed[0];
  return (
    <section className="card intro" aria-labelledby="done-title">
      <h2 id="done-title">{f?.supported ? "That's the whole job." : "Practice done."}</h2>
      <p>
        {f?.supported
          ? "You read the alarm, checked the clue that matters, used the rules and filed GO. That was the right call."
          : "The rules supported GO here: steering was flying and nothing disagreed. In the real shift, a call the rules do not support is a procedure citation."}
      </p>
      <p>On the real 1202, this is what Houston told the crew:</p>
      <ClipCaption id="goOnThatAlarm" />
      <p>The real shift has {SHIFT.records.length} alarms. Some are other codes, one says steering is lost, and some checks disagree. The fuel drains the whole time. Five wrong calls and the shift ends.</p>
      <button type="button" className="sign-btn start" onClick={onStart} autoFocus>START THE REAL SHIFT</button>
    </section>
  );
}

export function Desk({ shift, practice = false, autoStart = false, onPracticeDone }: { shift: Shift; practice?: boolean; autoStart?: boolean; onPracticeDone?: () => void }) {
  const { state, send } = useDesk(shift, { paused: practice });
  const [coachStep, setCoachStep] = useState(0);
  const step = practice ? coachIndex(coachStep, state) : COACH_STEPS.length;
  const target = practice && state.phase === "review" && step < COACH_STEPS.length ? COACH_STEPS[step]!.target : null;
  useEffect(() => {
    if (autoStart && state.phase === "intro") send({ type: "START" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Bring the part the coach points at into view.
  useEffect(() => {
    if (!target) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document.querySelector(`[data-coach="${target}"]`)?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  }, [target]);
  const [sound, setSoundState] = useState(soundPref);
  const setSound = (on: boolean) => { setSoundPref(on); setSoundState(on); };
  // When the player reads a 1202 or 1201 on the DSKY, the real 1969 call plays (sound on only), as the crew called it out after reading.
  useEffect(() => {
    if (!sound || state.phase !== "review" || state.readout.stage !== "shown") return;
    const real = realClipFor(shift.records[state.index]!.code);
    if (real) playClip(real);
  }, [state.readout.stage, state.index]); // eslint-disable-line react-hooks/exhaustive-deps
  // The real recordings play only when the sound switch is on. Their transcripts are always on screen.
  useEffect(() => {
    if (!sound || state.phase !== "ended") return;
    if (practice && state.filed[0]?.verdict === "GO") playClip("goOnThatAlarm");
    if (!practice && state.endedBy === "complete") playClip("eagleHasLanded");
  }, [state.phase]); // eslint-disable-line react-hooks/exhaustive-deps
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
      // Before the alarm is read, the keyboard drives the DSKY: V 0 5 N 0 9 Enter.
      if (!state.rulebookOpen && state.readout.stage !== "shown") {
        const key = fromKeyboard(e);
        // A typed key always goes to the DSKY, even when one of its keys has focus from a click. Only Enter on a button
        // outside the DSKY keeps its usual meaning (press that button), so keyboard users can still use the page.
        const onOtherButton = el.tagName === "BUTTON" && !el.closest(".dsky-unit");
        if (key && !(key === "ENTR" && onOtherButton)) {
          e.preventDefault();
          play("key");
          send({ type: "KEY", key });
          return;
        }
      }
      const k = e.key.toLowerCase();
      if (k === "escape" && state.rulebookOpen) return close();
      if (k === "l") return state.rulebookOpen ? close() : open("sheet");
      if (k === "b") return open("bulletins");
      if (state.rulebookOpen) return;
      if (state.readout.stage !== "shown") return;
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

  const status = practice ? "PRACTICE" : state.phase === "review" ? "SHIFT IN PROGRESS" : state.phase === "intro" ? "BRIEFING" : "SHIFT ENDED";
  return (
    <div className={`desk${target ? ` coach-${target}` : ""}`}>
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      <Header status={status} />
      <main id="main" tabIndex={-1}>

      {state.phase === "intro" && (
        <section className="card intro" aria-labelledby="intro-title">
          <h2 id="intro-title">The real shift: {shift.records.length} alarms</h2>
          <p>You are a flight controller during the landing. Alarms from Apollo&rsquo;s computer arrive one at a time. For each one:</p>
          <ol>
            <li><b>Read</b> the alarm on the DSKY (VERB 0 5, NOUN 0 9, ENTR), then its clues. The most important clue is whether steering is still flying.</li>
            <li><b>Check the rules.</b> The quick rules on the right always tell you the call. Checks cost fuel, but a check you skip still counts.</li>
            <li><b>Pick</b> GO or ABORT. You can change your mind.</li>
            <li><b>Sign &amp; file.</b> Then it is final.</li>
          </ol>
          <p>The fuel drains the whole time. Five wrong calls and the shift ends.</p>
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
          {practice && step < COACH_STEPS.length && <Coach state={state} step={step} onNext={() => setCoachStep(step + 1)} onSkip={() => onPracticeDone?.()} />}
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

      {state.phase === "ended" && practice && <PracticeDone state={state} onStart={() => onPracticeDone?.()} />}
      {state.phase === "ended" && !practice && <EndScreen shift={shift} state={state} onAgain={() => location.reload()} />}

      </main>
      <footer className="legal">AUTHORED SCENARIO · ILLUSTRATIVE TELEMETRY · NOT AFFILIATED WITH NASA</footer>
    </div>
  );
}
