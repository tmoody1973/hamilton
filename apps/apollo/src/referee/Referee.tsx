import { Lineage } from "../lineage/LineagePanel.js";
import { Header } from "../ui/Panels.js";
import { useEffect, useMemo, useRef, useState } from "react";
import comparisonJson from "../../referee/comparison.json";
import runsJson from "../../referee/emulator-runs.json";
import { apolloAt, hamiltonAt, summarize, summaryText } from "./derive.js";
import type { ComparisonData, EmulatorData } from "./types.js";
import "./referee.css";

const data = runsJson as unknown as EmulatorData;
const cmpData = comparisonJson as unknown as ComparisonData;
const GAPS = [1200, 600, 400, 300, 200, 100];
const PLAY_SECONDS = 10;
const VERDICT = { match: "Match", differs: "Differs", on_purpose: "On purpose" } as const;

export default function Referee() {
  const [gapIdx, setGapIdx] = useState(4);
  const [theft, setTheft] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const id = `gap${GAPS[gapIdx]}-steal${theft ? 13 : 0}`;
  const run = data.runs.find((r) => r.id === id)!;
  const cmp = cmpData.runs.find((r) => r.id === id)!;
  const end = run.endCycle;
  const raf = useRef(0);

  // Open on the moment that matters: just after the alarm if there was one, otherwise the end of the run.
  useEffect(() => { setCursor(run.alarm ? run.alarm.cycle + 100 : run.endCycle); setPlaying(false); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last; last = now;
      setCursor((c) => {
        const n = c + (dt / 1000 / PLAY_SECONDS) * end;
        if (n >= end) { setPlaying(false); return end; }
        return n;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, end]);

  const a = useMemo(() => apolloAt(run, cursor, data.slotsInTheProgram), [run, cursor]);
  const h = useMemo(() => hamiltonAt(cmp, cursor, cmp.hamilton.capacity), [cmp, cursor]);
  const sum = summarize(cmp.scoreboard);
  const ms = (c: number) => ((c * data.cycleMicroseconds) / 1000).toFixed(1);
  const used = a.slots.filter((s) => !s.free).length;
  const code = a.failreg.find((f) => f.endsWith("1202")) ?? a.failreg.find((f) => f !== "0000") ?? "0000";
  const digits = (f: string[]) => f.map((x) => x.padStart(5, "0"));
  const fail = digits(a.failreg);
  const headline = h.alarm ? `${h.alarm.sentence}` : h.waiting.length ? "All agents busy. Extra work is waiting." : "Every task has an agent.";

  return (
    <div className="desk about-page">
    <Header status="REFEREE" />
    <main id="main" tabIndex={-1} className="ref">
      <p className="ref-kicker">The Referee · the real 1969 code checks our work</p>
      <h2 className="ref-title">Same overload, two systems. Do they make the same calls?</h2>
      <section className="ref-guide" aria-labelledby="ref-why">
        <h2 id="ref-why">What this page is for</h2>
        <p>
          HAMILTON copies how the Apollo 11 computer handled overload. This page checks that claim against the real 1969 software instead of asking you to trust us.
          We overloaded the original program in an emulator until it raised its own 1202 alarm, recorded what it did, gave HAMILTON the same load, and compared the
          decisions. You don&rsquo;t need to read the old code: watch both sides fill up, then read the scoreboard.
        </p>
        <h3>How to use it</h3>
        <ol>
          <li><b>Pick a load</b> with the first slider: how fast keys are pressed. Fast key presses are what overloaded the 1969 program in our tests.</li>
          <li><b>Press Play.</b> On the left, the 1969 computer&rsquo;s job slots fill up until it raises 1202. On the right, HAMILTON gets the same jobs as agent tasks.</li>
          <li><b>Read the scoreboard</b> at the bottom. Each row is one decision, and it says whether both systems made the same call.</li>
        </ol>
      </section>
      <p className="ref-badge" role="note">Recorded, not running in your browser. Every number comes from <code>emulator-runs.json</code>.</p>

      <section className="ref-controls" aria-label="Overload controls">
        <label htmlFor="rate">How fast keys are pressed (the program's only overload we found)</label>
        <input id="rate" type="range" min={0} max={GAPS.length - 1} value={gapIdx} onChange={(e) => setGapIdx(Number(e.target.value))}
          aria-valuetext={`${run.params.keyInterruptsPerSecond} key interrupts per second`} />
        <output>{run.params.keyInterruptsPerSecond} per second</output>
        <label className="ref-check"><input type="checkbox" checked={theft} onChange={(e) => setTheft(e.target.checked)} /> Radar-style interference (13% of computer time stolen)</label>
        <p className="ref-small">
          {run.alarm ? `This run raised real alarm ${run.alarm.code} after ${run.alarm.press} key presses.` : "This run never overflowed the job slots."}{" "}
          In our recordings, stolen time alone never caused an alarm. A flood of key interrupts did.
        </p>
      </section>

      <div className="ref-play">
        <button type="button" onClick={() => { if (cursor >= end) setCursor(0); setPlaying((p) => !p); }}>{playing ? "Pause" : cursor >= end ? "Replay" : "Play"}</button>
        <input type="range" aria-label="Time in the recording" min={0} max={end} step={10} value={Math.round(cursor)}
          onChange={(e) => { setPlaying(false); setCursor(Number(e.target.value)); }} aria-valuetext={`${ms(cursor)} milliseconds of 1969 computer time`} />
        <span>{ms(cursor)} ms of 1969 time</span>
      </div>

      <div className="ref-cols">
        <section className="ref-apollo" aria-labelledby="ap-h">
          <h2 id="ap-h">The real 1969 software, recorded in an emulator</h2>
          <div className="ref-dsky" aria-live="polite">
            <div className="ref-fail" aria-label={`Alarm register ${fail.join(" ")}`}>
              {fail.map((f, i) => <span key={i} className={f.endsWith("1202") ? "hot" : ""}>{f}</span>)}
            </div>
            <p>
              {a.alarmRaised ? <>Alarm <strong>{code}</strong> is in the computer's alarm register. 1202 means the program ran out of job slots.</> : <>Alarm register: {code === "0000" ? "empty" : `${code} (the program raises 1107 by itself when it starts)`}.</>}
              {a.restarted && run.restart ? ` The program restarted ${((run.restart.cyclesAfterAlarm * data.cycleMicroseconds) / 1000).toFixed(1)} ms after the alarm. Lamp register (channel 163, octal): ${run.restart.lamps.ch163}.` : ""}
            </p>
          </div>
          <div className="ref-slot-head">
            <h3>Inside the computer: the {data.slotsInTheProgram} job slots</h3>
            <span className={used === data.slotsInTheProgram ? "full" : ""}>{used} OF {data.slotsInTheProgram} FULL</span>
          </div>
          <table>
            <thead><tr><th>Slot</th><th>Priority</th><th>What it is</th><th>After restart</th></tr></thead>
            <tbody>
              {a.slots.map((s) => (
                <tr key={s.set} className={s.free ? "free" : ""}>
                  <td>{s.set + 1}</td>
                  <td>{s.free ? "" : s.priority}</td>
                  <td>{s.free ? "free" : s.job}</td>
                  <td>{s.afterRestart}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="ref-small">
            Priorities and names are read from the emulator's memory and the program's source. We did not draw any of it. Provenance: {data.emulator.name} {data.emulator.version}
            , ROM sha-256 {data.rom.sha256.slice(0, 12)}…; the ROM matches the source we assembled except for a few words (see REPORT.md).
          </p>
        </section>

        <section className="ref-ham" aria-labelledby="h-h">
          <h2 id="h-h">HAMILTON, the same load as agent tasks</h2>
          <p className={`ref-alarm ${h.alarm ? "on" : ""}`} aria-live="polite">{headline}</p>
          <p className="ref-small">{h.running.length} of {cmp.hamilton.capacity} agents busy · {h.waiting.length} waiting · {h.done} finished</p>
          <table>
            <thead><tr><th>Agent</th><th>Working on</th><th>Priority</th></tr></thead>
            <tbody>
              {h.running.map((r) => <tr key={r.agent}><td>{r.agent}</td><td>{r.title}</td><td>{r.priority.replace("_", " ")}</td></tr>)}
              {h.running.length === 0 && <tr><td colSpan={3}>No agent is working</td></tr>}
            </tbody>
          </table>
          {h.waiting.length > 0 && <p className="ref-small">Waiting (paused or queued, nothing lost): {h.waiting.map((w) => w.title).join(", ")}</p>}
          <p className="ref-small">Each 1969 job is swapped for an agent task with the mapped priority, arriving at the same moment.</p>
        </section>
      </div>

      <section className="ref-score" aria-labelledby="sb-h">
        <div className="ref-score-head">
          <h2 id="sb-h">Scoreboard: did HAMILTON make the same call?</h2>
          <span className="pill">{summaryText(sum)}</span>
        </div>
        <table>
          <thead><tr><th>Decision</th><th>Real 1969 code</th><th>HAMILTON</th><th>Result</th></tr></thead>
          <tbody>
            {cmp.scoreboard.map((r) => (
              <tr key={r.id}><th scope="row">{r.decision}</th><td>{r.apollo}</td><td>{r.hamilton}</td><td className={`v-${r.result}`}>{VERDICT[r.result]}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="ref-small">
          What we claim: on these recorded loads, HAMILTON's real engine and the unmodified 1969 software are compared decision by decision, and the table above says
          where they differ. We do not claim the radar caused the 1202 (here it was a key-interrupt flood), that HAMILTON matches Apollo's decisions in general, or
          that the emulator's ROM is identical to the flown one.
        </p>
        <p className="ref-small">
          Planned difference: Apollo cleared jobs the restart discarded; HAMILTON pauses and saves them. How 1202 lines up: in 1969, any request that found no free job slot raised 1202 (EXECUTIVE.agc:207-208), whatever its priority. HAMILTON
          does the same: once per overload when work must wait, and again whenever it pauses routine work for something more important.
        </p>
        <details>
          <summary>How the translation works (assumptions)</summary>
          <ul>{cmpData.assumptions.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </details>
        <p className="ref-small">Named for Margaret Hamilton (1936–2026), who led the team at the MIT Instrumentation Laboratory that wrote Apollo&rsquo;s on-board flight software, and who is credited with naming the discipline of software engineering. Her team&rsquo;s error detection and recovery (restarts from a safe place, and the priority displays) is why the 1202 alarms during the Apollo 11 landing did not end it: the software dropped lower-priority work and kept the landing going. She died on September 30, 2026. The Executive that scheduled Apollo&rsquo;s jobs was designed by J. Halcombe Laning. HAMILTON is a tribute and is not affiliated with her family, her company or NASA.</p>
        <p className="ref-small"><a href="#/desk">Back to Mission Desk</a> · <a href="#/about">About HAMILTON and Margaret Hamilton</a></p>
      </section>

      <section className="ref-score">
        <Lineage headingId="ref-lineage" />
      </section>
    </main>
    </div>
  );
}
