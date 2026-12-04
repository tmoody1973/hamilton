// Turns an engine board or a recorded frame into what the screen shows.
// Pure functions, so they can be tested without a browser.
import type { Alarm, Board, FrameTask, LogEntry, Mode, Priority, Recording, RunRecording, Status } from "hamilton";

export interface ViewTask extends FrameTask {}

export interface ViewAgent {
  name: string;
  lastCheckIn: number;
  rateLimitedUntil: number | null;
}

export interface View {
  mode: Mode;
  capacity: number;
  now: number;
  tasks: ViewTask[];
  agents: ViewAgent[];
  alarms: Alarm[];
  log: LogEntry[];
}

export function viewFromBoard(b: Board): View {
  return {
    mode: b.mode,
    capacity: b.capacity,
    now: b.now,
    tasks: b.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      status: t.status,
      owner: t.owner,
      lastOwner: t.lastOwner,
      reservedFor: t.reservedFor,
      saved: t.savePoint?.stepName ?? null,
    })),
    agents: b.agents.map((a) => ({ name: a.name, lastCheckIn: a.lastCheckIn, rateLimitedUntil: a.rateLimitedUntil })),
    alarms: b.alarms,
    log: b.log,
  };
}

/** The board at one frame of a recording. Alarms and log entries appear once their time has come. */
export function viewFromFrame(run: RunRecording, index: number): View {
  const i = Math.min(Math.max(index, 0), run.frames.length - 1);
  const f = run.frames[i]!;
  return {
    mode: run.mode,
    capacity: run.capacity,
    now: f.now,
    tasks: f.tasks,
    agents: f.agents,
    alarms: run.alarms.filter((a) => a.time <= f.now),
    log: run.log.filter((l) => l.time <= f.now),
  };
}

export function lastFrameIndex(rec: Recording, which: "on" | "off"): number {
  return rec.runs[which].frames.length - 1;
}

export type AgentState = "working" | "ghost" | "idle" | "held_back";

export interface AgentCard {
  name: string;
  state: AgentState;
  task: ViewTask | null;
  /** One plain sentence under the name. */
  note: string;
}

/** Cards for the agents. A ghost is an agent whose task is held because it went quiet. */
export function agentCards(v: View): AgentCard[] {
  const names = new Set<string>(v.agents.map((a) => a.name));
  for (const t of v.tasks) {
    if (t.owner) names.add(t.owner);
    if (t.status === "held" && t.lastOwner) names.add(t.lastOwner);
  }
  return [...names].sort().map((name): AgentCard => {
    const running = v.tasks.find((t) => t.status === "running" && t.owner === name) ?? null;
    const held = v.tasks.find((t) => t.status === "held" && t.lastOwner === name) ?? null;
    const agent = v.agents.find((a) => a.name === name);
    const limited = agent?.rateLimitedUntil != null && v.now < agent.rateLimitedUntil;
    if (held && !running) {
      return {
        name,
        state: "ghost",
        task: held,
        note: `Went quiet. Task ${held.id} is held on the board. Nothing is lost.`,
      };
    }
    if (running) {
      return {
        name,
        state: "working",
        task: running,
        note: running.reservedFor === name ? "Told to switch to urgent work" : `Task ${running.id}: ${running.title}`,
      };
    }
    if (limited) return { name, state: "held_back", task: null, note: 'Told "too many requests". New work is held for a moment.' };
    return { name, state: "idle", task: null, note: "Waiting for work" };
  });
}

const STATUS_RANK: Record<Status, number> = { running: 0, held: 1, paused: 2, waiting: 3, done: 4 };
const PRIORITY_RANK: Record<Priority, number> = { critical: 0, normal: 1, can_wait: 2 };

export type BoardRow =
  | { kind: "task"; task: ViewTask }
  | { kind: "group"; count: number; priority: Priority; status: Status };

export interface BoardSummary {
  rows: BoardRow[];
  done: number;
  counts: Record<Status, number>;
}

/** Sort the board and fold the long tail into "+ N more" rows so it fits on a screen. */
export function boardRows(tasks: ViewTask[], limit = 10): BoardSummary {
  const counts: Record<Status, number> = { waiting: 0, running: 0, paused: 0, held: 0, done: 0 };
  for (const t of tasks) counts[t.status]++;
  const live = tasks
    .filter((t) => t.status !== "done")
    .sort(
      (a, b) =>
        STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        a.id.localeCompare(b.id, undefined, { numeric: true }),
    );
  // Running and held tasks always get their own row; the rest fill what is left.
  const must = live.filter((t) => t.status === "running" || t.status === "held");
  const rest = live.filter((t) => t.status !== "running" && t.status !== "held");
  const room = Math.max(0, limit - must.length);
  const shown = rest.slice(0, rest.length > room ? Math.max(0, room - 1) : room);
  const hidden = rest.slice(shown.length);
  const rows: BoardRow[] = [...must, ...shown].map((task) => ({ kind: "task", task }));
  const groups = new Map<string, { count: number; priority: Priority; status: Status }>();
  for (const t of hidden) {
    const key = `${t.status}/${t.priority}`;
    const g = groups.get(key) ?? { count: 0, priority: t.priority, status: t.status };
    g.count++;
    groups.set(key, g);
  }
  for (const g of groups.values()) rows.push({ kind: "group", ...g });
  return { rows, done: counts.done, counts };
}

export const PRIORITY_LABEL: Record<Priority, string> = { critical: "Critical", normal: "Normal", can_wait: "Can wait" };
export const STATUS_LABEL: Record<Status, string> = {
  running: "Running",
  waiting: "Waiting",
  paused: "Paused",
  held: "Held",
  done: "Done",
};

/** The one-line headline above the board. */
export function headline(v: View): string {
  const latest = v.alarms[v.alarms.length - 1];
  if (latest) return latest.sentence;
  const c = boardRows(v.tasks).counts;
  if (v.tasks.length === 0) return "The board is empty. Waiting for work.";
  return `All quiet. ${c.running} running, ${c.waiting} waiting, ${c.paused} paused, ${c.done} done.`;
}

/** A real service's time is a clock time; show it as the time of day. Below this it's a demo's time from zero. */
const CLOCK_TIME_FROM = Date.UTC(2001, 0, 1);

export function formatClock(ms: number): string {
  if (ms >= CLOCK_TIME_FROM) {
    const d = new Date(ms);
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
  }
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
