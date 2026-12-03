import { useAppApi } from "@kirocrew/app-sdk";
import { Badge, Card, CardTitle, EmptyState, PageHeader, StatCard } from "@kirocrew/app-sdk/ui";
import { useEffect, useState } from "react";
import type { Board } from "hamilton";
import { pageView } from "./model.js";

const PROMISE = "Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost.";

export default function HamiltonPage() {
  const api = useAppApi();
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const b = await api.get<Board>("/apps/hamilton/api/board");
        if (live) { setBoard(b); setError(null); }
      } catch {
        if (live) setError("HAMILTON is not answering. Check that the HAMILTON app is enabled; its service starts with the app.");
      }
    };
    void load();
    const t = setInterval(load, 1500);
    return () => { live = false; clearInterval(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const v = board ? pageView(board) : null;
  return (
    <>
      <PageHeader title="HAMILTON" subtitle={PROMISE} />
      <div className="px-6 pb-8 overflow-y-auto flex-1 min-h-0">
        {error && <Card><p role="alert" className="text-sm">{error}</p></Card>}
        {v && (
          <>
            <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(150px,1fr))] mb-6">
              <StatCard label="Agents working" value={`${v.busy} of ${v.capacity}`} accent />
              <StatCard label="Waiting" value={v.waiting} />
              <StatCard label="Paused, progress saved" value={v.pausedOrHeld} />
              <StatCard label="Done" value={v.done} />
            </div>
            <ul aria-label="Warning lights" className="flex flex-wrap gap-2 mb-4">
              {v.lights.map((l) => (
                <li key={l.id} title={l.meaning}
                  style={{ padding: "6px 10px", borderRadius: 6, fontFamily: "ui-monospace, monospace", fontSize: 13, fontWeight: 700,
                    background: l.on ? "#f5b829" : "transparent", color: l.on ? "#1a1300" : "inherit", border: "1px solid currentColor", opacity: l.on ? 1 : 0.6 }}>
                  {l.label} <span className="sr-only">{l.on ? "on" : "off"}: {l.meaning}</span>
                </li>
              ))}
            </ul>
            <Card>
              <CardTitle>Latest alarm</CardTitle>
              {v.latestAlarm ? (
                <div aria-live="polite">
                  <p className="text-sm"><Badge>{v.latestAlarm.display} · {v.latestAlarm.level}</Badge> {v.latestAlarm.sentence}</p>
                  <p className="text-sm text-muted">What to do: {v.latestAlarm.whatToDo}</p>
                </div>
              ) : <p className="text-sm text-muted">No alarms. {v.mode === "off" ? "HAMILTON is off: work is handed out in arrival order." : "Every call so far was routine."}</p>}
            </Card>
            <div className="mt-4"><Card>
              <CardTitle>Job board</CardTitle>
              {v.tasks.length === 0 ? (
                <EmptyState title="No tasks yet" description="Agents with the hamilton-checkin skill ask HAMILTON for work. Tasks added through the HAMILTON tools appear here." />
              ) : (
                <table className="w-full text-sm">
                  <thead><tr><th className="text-left">Task</th><th className="text-left">Priority</th><th className="text-left">Status</th><th className="text-left">Agent</th><th className="text-left">Saved steps</th></tr></thead>
                  <tbody>{v.tasks.map((t) => (
                    <tr key={t.id}><td>{t.title}</td><td>{t.priority}</td><td>{t.status}</td><td>{t.agent}</td><td>{t.savedSteps}</td></tr>
                  ))}</tbody>
                </table>
              )}
            </Card></div>
            <div className="mt-4"><Card>
              <CardTitle>What HAMILTON did</CardTitle>
              <ul className="text-sm">{v.log.map((l, i) => <li key={i}>{l}</li>)}</ul>
            </Card></div>
          </>
        )}
      </div>
    </>
  );
}
