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
            <tr>
              <td colSpan={5} className="muted">
                {done > 0 ? `Everything is finished: ${done} tasks done.` : "Nothing on the board yet. Tasks appear here as soon as an agent or "}
                {done === 0 && <code>hamilton add</code>}
                {done === 0 && " puts one on."}
              </td>
            </tr>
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

const GUIDE_KEY = "hamilton-guide-closed";

/** "What am I looking at?" in plain English. Open the first time; remembers if you close it. */
export function Guide() {
  const startOpen = typeof localStorage === "undefined" || localStorage.getItem(GUIDE_KEY) !== "1";
  return (
    <details
      className="card guide"
      open={startOpen}
      onToggle={(e) => {
        try {
          localStorage.setItem(GUIDE_KEY, (e.currentTarget as HTMLDetailsElement).open ? "0" : "1");
        } catch {
          // private mode: nothing to remember
        }
      }}
    >
      <summary><h2>How to read this board</h2></summary>
      <p>
        HAMILTON is a scheduler your AI agents check in with. Each time an agent checks in, HAMILTON tells it what to work on. The most important work goes first,
        and paused work keeps its saved progress.
      </p>
      <div className="guide-cols">
      <ul className="guide-list">
        <li><b>The banner</b> just above is the latest alarm, with what it means and what to do. No alarm means everything is fine.</li>
        <li><b>The agent cards</b> show what each agent is doing now and the last step it saved.</li>
        <li><b>The job board</b> lists every task, most important first, with its status and last save point.</li>
        <li><b>The check-ins</b> say in plain English what just happened, newest first.</li>
      </ul>
      <ul className="guide-key" aria-label="What a status means">
        <li><Pill kind="status-running">Running</Pill> an agent is working on it.</li>
        <li><Pill kind="status-waiting">Waiting</Pill> in line for the next free agent.</li>
        <li><Pill kind="status-paused">Paused</Pill> set aside for more urgent work. Its progress is saved, and it resumes from there.</li>
        <li><Pill kind="status-held">Held</Pill> its agent went quiet for 2 minutes. Its progress is saved and it can go to another agent.</li>
        <li><Pill kind="status-done">Done</Pill> finished. A finished step is never run again.</li>
      </ul>
      </div>
    </details>
  );
}

/** For a live board with nothing on it: how to get work onto it, in three steps. */
export function GetStarted({ onWatchDemo, remote = false }: { onWatchDemo: () => void; remote?: boolean }) {
  return (
    <section className="card get-started" aria-labelledby="get-started">
      <h2 id="get-started">{remote ? "Our hosted HAMILTON is quiet right now" : "This board is empty. Here\u2019s how to use it"}</h2>
      {remote && (
        <p className="hosted-note">
          This is our shared demo service. It clears itself after an hour with no activity, so it is often empty. Connecting agents and adding tasks need
          the write token (judges: it is in the testing instructions). The tasks appear here the moment an agent checks in. To try HAMILTON yourself, run
          your own copy:
        </p>
      )}
      <ol className="steps">
        <li>
          <b>Run HAMILTON.</b> On your computer: <code>pnpm hamilton serve</code> (from the HAMILTON folder). It runs at <code>http://localhost:4141</code>.
        </li>
        <li>
          <b>Connect your agents.</b> Add <code>http://localhost:4141/mcp</code> to your agent&rsquo;s MCP settings, or install the Kiro Crew app. MCP is the standard
          way AI agents use tools.
        </li>
        <li>
          <b>Add work.</b> Your agents can, or you can from a terminal:{" "}
          <code>pnpm -s hamilton add &quot;Fix the login bug&quot; --priority critical</code>. The task appears here at once.
        </li>
      </ol>
      <p>
        Just looking? <button type="button" className="btn" onClick={onWatchDemo}>Watch the recorded demo</button>{" "}
        It plays three scripted agents through a flood of work, an urgent fix and a crash.
      </p>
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
