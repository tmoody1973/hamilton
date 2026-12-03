import { ClipCaption } from "./ClipCaption.js";
import { useEffect, useRef } from "react";
import { fiveDigits } from "../desk/alarms.js";
import { summarize, type DeskState } from "../desk/desk.js";
import { secondsSinceSameCode } from "../desk/rules.js";
import type { Shift } from "../desk/types.js";
import { fmtClock } from "./format.js";

/**
 * Where "Now watch HAMILTON do it" goes: the App 2 replay on the dashboard.
 * Set VITE_REPLAY_URL when both apps are hosted together. The default is the local dashboard.
 */
export const DEFAULT_REPLAY_URL: string =
  (import.meta.env?.VITE_REPLAY_URL as string | undefined) ?? "http://localhost:5173/?replay=./recordings/app2-demo.json";

const times = (n: number) => (n === 1 ? "1 time" : `${n} times`);

const TITLE: Record<string, string> = {
  complete: "Shift complete.",
  fuel: "Out of propellant. Shift ended.",
  citations: "Fifth procedure citation. Shift ended.",
};

export function EndScreen({ shift, state, replayUrl = DEFAULT_REPLAY_URL, onAgain }: { shift: Shift; state: DeskState; replayUrl?: string; onAgain: () => void }) {
  const sum = summarize(state);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const reentry = state.reentries[0];
  const reachedRestart = state.reentries.length > 0 || !!state.restart;
  const restartText = reentry
    ? reentry.late
      ? `Keyed the program back in after a restart, but after the ${shift.restartWindow}-second window (${reentry.seconds.toFixed(1)} s)`
      : `Keyed the program back in after a restart, in ${reentry.seconds.toFixed(1)} s`
    : reachedRestart
      ? "Reached a restart but did not finish re-entering the program"
      : "Did not reach the restart";
  const repeatsShown = state.filed.filter((f) => {
    const i = shift.records.findIndex((r) => r.id === f.recordId);
    return secondsSinceSameCode(shift, i) !== null;
  }).length;

  const rows: { you: string; hamilton: string; note?: string }[] = [
    { you: `Looked up the alarm in the rulebook, ${times(sum.rulebookOpens)}`, hamilton: "Every alarm carries its plain meaning and what to do." },
    { you: `Filed GO, safe to continue, ${times(sum.goCalls)}`, hamilton: "Alarm level \u201cnoted\u201d or \u201crecovered\u201d: work carries on." },
    { you: `Filed ABORT, stop and get help, ${times(sum.abortCalls)}`, hamilton: "Alarm level \u201cstopped\u201d: work has halted and a person is needed." },
    { you: restartText, hamilton: "A crashed agent asks \u201cwhere was I?\u201d and resumes from its save point." },
    {
      you: `Checked how soon the alarm repeated (the evidence line showed a repeat on ${repeatsShown} of your ${sum.calls} records)`,
      hamilton: "Stretch, not built yet: raising the level when the same alarm keeps repeating.",
      note: "stretch",
    },
  ];

  return (
    <section className="card end" aria-labelledby="end-title">
      <h2 id="end-title" ref={heading} tabIndex={-1}>{TITLE[state.endedBy ?? "complete"]}</h2>
      {state.endedBy === "complete" && <ClipCaption id="eagleHasLanded" label="Hear the real landing call" />}
      <ul className="stats">
        <li><b>{sum.calls}</b> calls made ({sum.goCalls} GO, {sum.abortCalls} ABORT)</li>
        <li><b>{sum.supported}</b> supported by the rules in force</li>
        <li><b>{sum.citations}</b> procedure citations</li>
        <li><b>{fmtClock(sum.seconds)}</b> at the desk{sum.calls > 0 ? `, about ${Math.round(sum.seconds / sum.calls)} s a call` : ""}</li>
        <li><b>{sum.fuelLeft} s</b> propellant left</li>
      </ul>

      <div className="bridge">
        <p className="bridge-lead">HAMILTON makes these calls for AI agents without anyone at the desk.</p>
        <table className="bridge-table">
          <caption className="label">What you did, and what HAMILTON does</caption>
          <thead>
            <tr><th scope="col">AT THE DESK, YOU</th><th scope="col">HAMILTON</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.you} className={r.note === "stretch" ? "stretch" : ""}>
                <td>{r.you}</td>
                <td>{r.hamilton}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">
          The replay runs scripted agents (no AI) through the same kind of crisis: a flood of routine work, an urgent fix, a crash.
          HAMILTON&rsquo;s calls come from rules in code, the same alarm reference you just read in the rulebook.
        </p>
        <p className="end-actions">
          <a className="sign-btn start link-btn" href={replayUrl}>NOW WATCH HAMILTON DO IT</a>
          <a className="key again link-btn" href="#/referee">SEE THE REAL 1969 CODE CHECK HAMILTON</a>
          <button type="button" className="key again" onClick={onAgain}>PLAY AGAIN</button>
        </p>
      </div>

      <details className="end-details">
        <summary>Your log, record by record</summary>
        <ol className="end-log">
          {state.filed.map((f, i) => (
            <li key={f.recordId}>
              {String(i + 1).padStart(2, "0")} · {fiveDigits(f.code)} · filed {f.verdict} · {f.supported ? "supported" : `cited (the rules supported ${f.expected})`}
              {f.finding ? ` · your finding: ${f.finding.toLowerCase()}` : ""}
              {f.checksRun.length ? ` · checks: ${f.checksRun.join(", ").toLowerCase()}` : ""}
            </li>
          ))}
          {state.citations.map((c, i) => <li key={`c${i}`} className="bad">Citation {i + 1}: {c.text}</li>)}
        </ol>
      </details>
    </section>
  );
}
