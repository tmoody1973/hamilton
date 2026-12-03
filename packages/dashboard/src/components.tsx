import { useState } from "react";
import { ALARM_REFERENCE } from "hamilton/alarm-reference";
import type { Alarm } from "hamilton";
import { post } from "./api.js";
import {
  agentCards,
  boardRows,
  formatClock,
  headline,
  PRIORITY_LABEL,
  STATUS_LABEL,
  type AgentCard,
  type View,
} from "./model.js";

export function Pill({ kind, children }: { kind: string; children: React.ReactNode }) {
  return <span className={`pill pill-${kind}`}>{children}</span>;
}

export function AlarmBanner({ view }: { view: View }) {
  const latest: Alarm | undefined = view.alarms[view.alarms.length - 1];
  return (
    <section className={`banner ${latest ? "banner-alarm" : "banner-quiet"}`} aria-live="polite">
      {latest ? (
        <>
          <div className="banner-top">
            <span className="mono banner-code">{`ALARM ${latest.display}`}</span>
            <Pill kind={`level-${latest.level}`}>{latest.level}</Pill>
          </div>
          <p className="banner-sentence">{latest.sentence}</p>
          <p className="banner-todo">What to do: {latest.whatToDo}</p>
        </>
      ) : (
        <p className="banner-sentence">{headline(view)}</p>
      )}
    </section>
  );
}

function AgentCardView({ card }: { card: AgentCard }) {
  return (
    <div className={`agent agent-${card.state}`}>
      <div className="agent-head">
        <span className="avatar" aria-hidden="true">{card.state === "ghost" ? "👻" : card.name.slice(-1)}</span>
        <div>
          <strong>{card.name}</strong>
          <span className="agent-state"> · {card.state === "held_back" ? "held back" : card.state}</span>
        </div>
      </div>
      <p className="agent-note">{card.note}</p>
      {card.task?.saved && <span className="saved">Saved: {card.task.saved}</span>}
      {card.state === "ghost" && <span className="saved saved-wait">Waiting to resume</span>}
    </div>
  );
}

export function AgentCards({ view }: { view: View }) {
  const cards = agentCards(view);
  if (cards.length === 0) return null;
  return (
    <section aria-label="Agents">
      <div className="agents">{cards.map((c) => <AgentCardView key={c.name} card={c} />)}</div>
    </section>
  );
}

export function JobBoard({ view }: { view: View }) {
  const { rows, done, counts } = boardRows(view.tasks);
  return (
    <section className="card">
      <div className="card-head">
        <h2>Job board</h2>
        <span className="muted">
          {counts.running} of {view.capacity} slots busy · {counts.waiting} waiting · {counts.paused} paused · {counts.held} held · {done} done
        </span>
      </div>
      <table className="board">
        <thead>
          <tr><th>Task</th><th>Priority</th><th>Status</th><th>Held by</th><th>Last save point</th></tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={5} className="muted">{done > 0 ? `Everything is finished: ${done} tasks done.` : "Nothing on the board yet."}</td></tr>
          )}
          {rows.map((r, i) =>
            r.kind === "task" ? (
              <tr key={r.task.id} className={`row-${r.task.status}`}>
                <td><span className="task-id">Task {r.task.id}</span> {r.task.title}</td>
                <td><Pill kind={`prio-${r.task.priority}`}>{PRIORITY_LABEL[r.task.priority]}</Pill></td>
                <td><Pill kind={`status-${r.task.status}`}>{STATUS_LABEL[r.task.status]}</Pill></td>
                <td>{r.task.owner ?? (r.task.status === "held" ? `${r.task.lastOwner} (quiet)` : r.task.reservedFor ? `→ ${r.task.reservedFor}` : "")}</td>
                <td className="muted">{r.task.saved ?? ""}</td>
              </tr>
            ) : (
              <tr key={`g${i}`} className={`row-${r.status}`}>
                <td>+ {r.count} more routine tasks</td>
                <td><Pill kind={`prio-${r.priority}`}>{PRIORITY_LABEL[r.priority]}</Pill></td>
                <td><Pill kind={`status-${r.status}`}>{STATUS_LABEL[r.status]}</Pill></td>
                <td /><td />
              </tr>
            ),
          )}
        </tbody>
      </table>
      <p className="muted small">Safety net: if an agent goes quiet for 2 minutes, HAMILTON treats it as crashed and hands its task to another agent.</p>
    </section>
  );
}

export function CheckinLog({ view }: { view: View }) {
  const entries = [...view.log].reverse().slice(0, 14);
  return (
    <section className="card">
      <div className="card-head"><h2>The check-ins, in plain English</h2></div>
      {entries.length === 0 && <p className="muted">Nothing yet.</p>}
      <ul className="log">
        {entries.map((e) => (
          <li key={e.id} className={`log-${e.kind}`}>
            <span className="log-time mono">{formatClock(e.time)}</span> {e.sentence}
          </li>
        ))}
      </ul>
    </section>
  );
}

const ATTACKS: { label: string; body: Record<string, unknown> }[] = [
  { label: "Flood: 30 routine tasks", body: { type: "flood", count: 30, priority: "can_wait" } },
  { label: "Urgent security fix", body: { type: "urgent", id: "13", title: "Fix: login accepts an empty password" } },
  { label: "Crash Agent C", body: { type: "crash", agent: "Agent C" } },
  { label: "Garbled task", body: { type: "bad_data" } },
  { label: "Damage a save point", body: { type: "bad_save" } },
  { label: "Rate-limit Agent A", body: { type: "rate_limit", agent: "Agent A" } },
  { label: "Kill HAMILTON", body: { type: "kill_hamilton" } },
];

export function SimSupPanel({ view }: { view: View }) {
  const [msg, setMsg] = useState<string>("");
  const fire = async (body: Record<string, unknown>) => {
    const r = await post("/simsup/fire", body);
    setMsg(r.message);
  };
  const toggle = async () => setMsg((await post("/mode", { mode: view.mode === "on" ? "off" : "on" })).message);
  return (
    <section className="card simsup">
      <div className="card-head">
        <h2>SimSup</h2>
        <button className={`switch switch-${view.mode}`} onClick={toggle} aria-pressed={view.mode === "on"}>
          HAMILTON {view.mode === "on" ? "ON" : "OFF"}
        </button>
      </div>
      <p className="muted small">SimSup throws failures at the board, like Apollo's simulation supervisors did.</p>
      <div className="attacks">
        {ATTACKS.map((a) => (
          <button key={a.label} className="btn" onClick={() => fire(a.body)}>{a.label}</button>
        ))}
      </div>
      <p className="muted small" role="status">{msg}</p>
    </section>
  );
}

export function AlarmReferencePage() {
  return (
    <section className="card">
      <div className="card-head"><h2>Alarm reference</h2></div>
      <p className="muted">
        In 1969, flight controller Jack Garman kept a handwritten list of every alarm code and what to do about each. This is HAMILTON's version.
        Codes marked "planned" are not raised yet.
      </p>
      <table className="board ref">
        <thead>
          <tr><th>Code</th><th>1969 meaning</th><th>For AI agents</th><th>Level</th><th>What to do</th><th>1969 source</th></tr>
        </thead>
        <tbody>
          {ALARM_REFERENCE.map((r) => (
            <tr key={r.code} className={r.status === "planned" ? "row-planned" : ""}>
              <td className="mono big">{r.display}</td>
              <td>{r.meaning1969}</td>
              <td>{r.meaningHamilton}</td>
              <td><Pill kind={`level-${r.level}`}>{r.level}</Pill>{r.status === "planned" && <Pill kind="planned">planned</Pill>}</td>
              <td>{r.whatToDo}</td>
              <td className="mono small">{r.source1969}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Without / With HAMILTON, side by side, in replay mode. */
export function Compare({ on, off }: { on: View; off: View }) {
  const crit = (v: View) => v.tasks.find((t) => t.priority === "critical") ?? null;
  const line = (v: View, hamilton: boolean): string => {
    const t = crit(v);
    if (!t) return "No urgent task yet.";
    if (t.status === "done") return `Task ${t.id} is done.`;
    if (t.status === "running") return `Task ${t.id} is being worked on by ${t.owner}.`;
    const ahead = v.tasks.filter((x) => x.status === "waiting" || x.status === "paused").length;
    return hamilton ? `Task ${t.id} is ${t.status}.` : `Task ${t.id} is still waiting, behind ${Math.max(0, ahead - 1)} other tasks.`;
  };
  const col = (v: View, hamilton: boolean) => {
    const c = boardRows(v.tasks).counts;
    return (
      <div className={`compare-col ${hamilton ? "with" : "without"}`}>
        <div className="card-head">
          <h2 className="compare-title">{hamilton ? "With HAMILTON" : "Without HAMILTON"}</h2>
          <Pill kind={hamilton ? "with" : "without"}>{hamilton ? "Under control" : "Falling behind"}</Pill>
        </div>
        <p className="compare-line"><span className="eyebrow">Security fix</span>{line(v, hamilton)}</p>
        <p className="compare-line"><span className="eyebrow">The backlog</span>{c.running} running, {c.waiting} waiting, {c.paused} paused, {c.done} done</p>
        <p className="compare-line"><span className="eyebrow">Alarms</span>{v.alarms.length ? v.alarms[v.alarms.length - 1]!.sentence : "None. Nothing tells the developer."}</p>
      </div>
    );
  };
  return (
    <section className="compare">
      {col(off, false)}
      {col(on, true)}
    </section>
  );
}
