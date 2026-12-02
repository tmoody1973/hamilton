import { useEffect, useState } from "react";
import { FORCE_REPLAY, IS_REMOTE, REPLAY_URL, TOKEN, probe, showSimSup, useLiveView, useReplay } from "./api.js";
import { AgentCards, AlarmBanner, AlarmReferencePage, CheckinLog, Compare, JobBoard, Pill, SimSupPanel } from "./components.js";
import { formatClock } from "./model.js";

type Source = "checking" | "live" | "replay";

function useHash(): string {
  const [h, setH] = useState(typeof location === "undefined" ? "" : location.hash);
  useEffect(() => {
    const on = () => setH(location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return h;
}

export function App() {
  const [source, setSource] = useState<Source>(FORCE_REPLAY ? "replay" : "checking");
  const hash = useHash();

  useEffect(() => {
    if (source !== "checking") return;
    probe().then((ok) => setSource(ok ? "live" : "replay"));
  }, [source]);

  const live = useLiveView(source === "live");
  const replay = useReplay(source === "replay", REPLAY_URL);
  const view = source === "live" ? live.view : replay.view;
  const onReference = hash === "#/alarms";

  return (
    <main>
      <header className="top">
        <div>
          <p className="eyebrow">Kiro coding agents · HAMILTON</p>
          <h1>The job board</h1>
        </div>
        <div className="top-right">
          {source === "live" && <Pill kind={live.connected ? "with" : "without"}>{live.connected ? "Live" : "Reconnecting"}</Pill>}
          {source === "replay" && <Pill kind="sim">Recorded demo · scripted agents</Pill>}
          {view && <Pill kind={view.mode === "on" ? "with" : "without"}>HAMILTON {view.mode === "on" ? "ON" : "OFF"}</Pill>}
        </div>
      </header>

      <nav className="tabs" aria-label="Pages">
        <a href="#/" className={!onReference ? "tab active" : "tab"}>Job board</a>
        <a href="#/alarms" className={onReference ? "tab active" : "tab"}>Alarm reference</a>
      </nav>

      {source === "replay" && !FORCE_REPLAY && (
        <p className="notice">No live HAMILTON was found at this address, so this is a recorded run of the demo script. Start it with <code>pnpm hamilton serve</code> to see the live board.</p>
      )}

      {onReference ? (
        <AlarmReferencePage />
      ) : source === "checking" || !view ? (
        <p className="muted">{replay.error ?? "Looking for HAMILTON…"}</p>
      ) : (
        <>
          {source === "replay" && replay.rec && (
            <section className="card controls" aria-label="Replay controls">
              <button className="btn" onClick={() => { if (replay.index >= replay.total - 1) replay.setIndex(0); replay.setPlaying(!replay.playing); }}>
                {replay.playing ? "Pause" : "Play"}
              </button>
              <input
                type="range"
                aria-label="Time in the recording"
                min={0}
                max={Math.max(0, replay.total - 1)}
                value={replay.index}
                onChange={(e) => { replay.setPlaying(false); replay.setIndex(Number(e.target.value)); }}
              />
              <span className="mono">{formatClock(view.now)}</span>
              <button className="btn" onClick={() => { replay.setIndex(0); replay.setPlaying(true); }}>Restart</button>
              <button className="btn" onClick={() => replay.setWhich(replay.which === "on" ? "off" : "on")}>
                Show HAMILTON {replay.which === "on" ? "off" : "on"}
              </button>
              <p className="muted small full">{replay.rec.description}</p>
            </section>
          )}
          {source === "live" && view.tasks.length === 0 && view.agents.length === 0 && (
            <p className="notice">
              This live HAMILTON has nothing on its board right now.{" "}
              <button type="button" className="btn" onClick={() => setSource("replay")}>Watch the recorded demo</button>
            </p>
          )}
          <AlarmBanner view={view} />
          {source === "replay" && replay.other && (
            <Compare on={replay.which === "on" ? view : replay.other} off={replay.which === "on" ? replay.other : view} />
          )}
          <AgentCards view={view} />
          <div className="grid">
            <JobBoard view={view} />
            <CheckinLog view={view} />
          </div>
          {source === "live" && showSimSup(IS_REMOTE, TOKEN) && <SimSupPanel view={view} />}
        </>
      )}
      <footer className="muted small">HAMILTON · after the Apollo 11 computer. Not affiliated with NASA.</footer>
    </main>
  );
}
