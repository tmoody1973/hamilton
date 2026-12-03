// Pure helpers the Referee page uses to show "what was true at this moment". Browser-safe, no engine import.
import type { Comparison, EmulatorRun, ScoreRow } from "./types.js";
import { apolloPriorityNumber, titleFor } from "./translate.js";

export interface SlotView {
  set: number;
  free: boolean;
  priority: number | null;
  job: string;
  /** Only meaningful once the alarm has happened. */
  afterRestart: "" | "cleared by the restart";
}
export interface ApolloView {
  slots: SlotView[];
  failreg: string[];
  alarmRaised: boolean;
  restarted: boolean;
}
/** The last recorded sample at or before the cursor. */
export function apolloAt(run: EmulatorRun, cursor: number, slotCount: number): ApolloView {
  let cur = run.samples[0]!;
  for (const s of run.samples) {
    if (s.c <= cursor) cur = s;
    else break;
  }
  const alarmRaised = !!run.alarm && cursor >= run.alarm.cycle;
  const restarted = !!run.restart && cursor >= run.restart.cycle;
  const at = (c: number) => [...run.samples].reverse().find((s) => s.c <= c) ?? run.samples[0]!;
  const atAlarm = run.alarm ? new Set(at(run.alarm.cycle).busy.map((b) => b.set)) : new Set<number>();
  const slots: SlotView[] = Array.from({ length: slotCount }, (_, set) => {
    const b = cur.busy.find((x) => x.set === set);
    const pri = b ? apolloPriorityNumber(b.priority) : null;
    const job = b ? (b.job === "running now" || b.job === "(no label nearby)" ? (pri === 12 ? "Keyboard handler (under way)" : "Job under way") : titleFor(b.job)) : "";
    return { set, free: !b, priority: pri, job, afterRestart: alarmRaised && atAlarm.has(set) ? "cleared by the restart" : "" };
  });
  return { slots, failreg: cur.failreg, alarmRaised, restarted };
}

export interface HamiltonView {
  running: { agent: string; title: string; priority: string }[];
  waiting: { title: string; priority: string }[];
  done: number;
  alarm: { code: string; level: string; sentence: string } | null;
}
export function hamiltonAt(cmp: Comparison, cursor: number, capacity: number): HamiltonView {
  const tasks = new Map(cmp.tasks.map((t) => [t.id, t]));
  const arrived = new Set<string>(), finished = new Set<string>(), agentTask = new Map<string, string>();
  let alarm: HamiltonView["alarm"] = null;
  for (const e of cmp.hamilton.events) {
    if (e.c > cursor) break;
    if (e.kind === "arrive") arrived.add(e.taskId);
    else if (e.kind === "start") {
      for (const [a, t] of agentTask) if (t === e.taskId) agentTask.delete(a);
      agentTask.set(e.agent, e.taskId);
    } else if (e.kind === "finish") {
      finished.add(e.taskId);
      if (agentTask.get(e.agent) === e.taskId) agentTask.delete(e.agent);
    } else alarm = { code: e.code, level: e.level, sentence: e.sentence };
  }
  const runningIds = new Set(agentTask.values());
  const running = Array.from({ length: capacity }, (_, i) => `Agent ${i + 1}`)
    .filter((a) => agentTask.has(a))
    .map((a) => ({ agent: a, title: tasks.get(agentTask.get(a)!)!.title, priority: tasks.get(agentTask.get(a)!)!.hamiltonPriority }));
  const waiting = [...arrived]
    .filter((id) => !runningIds.has(id) && !finished.has(id))
    .map((id) => ({ title: tasks.get(id)!.title, priority: tasks.get(id)!.hamiltonPriority }));
  return { running, waiting, done: finished.size, alarm };
}

export interface Summary {
  match: number;
  differs: number;
  onPurpose: number;
  total: number;
}
export const summarize = (rows: ScoreRow[]): Summary => ({
  match: rows.filter((r) => r.result === "match").length,
  differs: rows.filter((r) => r.result === "differs").length,
  onPurpose: rows.filter((r) => r.result === "on_purpose").length,
  total: rows.length,
});
export const summaryText = (s: Summary): string =>
  `${s.match} of ${s.total} decisions match` + (s.onPurpose ? `, ${s.onPurpose} differs on purpose` : "") + (s.differs ? `, ${s.differs} differs` : "");
