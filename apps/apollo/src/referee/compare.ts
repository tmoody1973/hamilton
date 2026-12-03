// Node only: this drives the real HAMILTON engine (which uses node:sqlite), so it runs at build time and in tests.
// The Referee page plays back the saved result and never imports this file.
import { Hamilton } from "hamilton";
import { translate } from "./translate.js";
import type { Comparison, EmulatorData, EmulatorRun, HamiltonEvent, HamiltonRun, ScoreRow, TranslatedTask, Verdict } from "./types.js";

/** Engine time here is the emulator's own cycle count, so both sides share one clock. */
const NEVER = 1e15;

export function runHamilton(tasks: TranslatedTask[], capacity: number): HamiltonRun {
  // Aging and the silence rule are turned off: the scenario lasts a few milliseconds of 1969 time, and nothing should be
  // judged "crashed" or "waiting too long" on the strength of a time unit that is only a cycle count.
  const h = new Hamilton({ path: ":memory:", capacity, silenceMs: NEVER, agingMs: NEVER });
  const agents = Array.from({ length: capacity }, (_, i) => `Agent ${i + 1}`);
  const busyUntil = new Map<string, { at: number; taskId: string }>();
  const events: HamiltonEvent[] = [];
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const pending = [...tasks].sort((a, b) => a.arriveCycle - b.arriveCycle || a.id.localeCompare(b.id, undefined, { numeric: true }));
  let alarmsSeen = 0, maxRunning = 0, maxWaiting = 0, finishedAllAt: number | null = null, i = 0;

  const assign = (now: number) => {
    for (const a of agents) {
      if (busyUntil.has(a)) continue;
      const r = h.nextTask(a, now);
      if (r.kind !== "task") continue;
      const t = byId.get(r.task.id)!;
      busyUntil.set(a, { at: now + t.durationCycles, taskId: t.id });
      events.push({ c: now, kind: "start", taskId: t.id, agent: a });
    }
  };
  const noteAlarms = (now: number) => {
    const all = h.getBoard(now).alarms;
    for (const al of all.slice(alarmsSeen)) events.push({ c: now, kind: "alarm", code: al.display, level: al.level, sentence: al.sentence });
    alarmsSeen = all.length;
  };

  while (i < pending.length || busyUntil.size > 0) {
    const nextFinish = Math.min(Infinity, ...[...busyUntil.values()].map((b) => b.at));
    const nextArrive = i < pending.length ? pending[i]!.arriveCycle : Infinity;
    const now = Math.min(nextFinish, nextArrive);

    // Finishes first, so a slot freed at the same instant is available to an arrival.
    for (const [agent, b] of [...busyUntil.entries()].sort((x, y) => x[1].at - y[1].at)) {
      if (b.at !== now) continue;
      h.saveProgress(agent, b.taskId, { stepId: "done", stepName: "done" }, now);
      busyUntil.delete(agent);
      events.push({ c: now, kind: "finish", taskId: b.taskId, agent });
    }
    while (i < pending.length && pending[i]!.arriveCycle === now) {
      const t = pending[i++]!;
      const r = h.addTask({ id: t.id, title: t.title, priority: t.hamiltonPriority }, now);
      if (!r.ok) throw new Error(`HAMILTON refused ${t.id}: ${r.reason}`);
      events.push({ c: now, kind: "arrive", taskId: t.id });
    }
    assign(now);
    noteAlarms(now);
    const board = h.getBoard(now);
    maxRunning = Math.max(maxRunning, board.tasks.filter((t) => t.status === "running").length);
    maxWaiting = Math.max(maxWaiting, board.tasks.filter((t) => t.status === "waiting" || t.status === "paused" || t.status === "held").length);
    if (i >= pending.length && busyUntil.size === 0) finishedAllAt = now;
  }
  const end = h.getBoard(finishedAllAt ?? 0);
  const tasksLost = tasks.length - end.tasks.filter((t) => t.status === "done").length;
  h.close();
  return { capacity, events, maxRunning, maxWaiting, tasksLost, finishedAllAt };
}

const maxBusy = (run: EmulatorRun) => Math.max(0, ...run.samples.map((s) => s.busy.length));

export function scoreboard(run: EmulatorRun, tasks: TranslatedTask[], ham: HamiltonRun, slots: number): ScoreRow[] {
  const real = tasks.filter((t) => !t.overflowRequest);
  const startedAtOnce = ham.events.filter((e) => e.kind === "start").filter((e) => {
    const t = tasks.find((x) => x.id === e.taskId)!;
    return e.c === t.arriveCycle && !t.overflowRequest;
  }).length;
  const overflowed = !!run.alarm;
  const cleared = real.filter((t) => t.apolloOutcome === "cleared by the restart").length;
  const hamAlarms = ham.events.filter((e): e is Extract<HamiltonEvent, { kind: "alarm" }> => e.kind === "alarm");
  const queued = ham.maxWaiting > 0;
  const rows: ScoreRow[] = [];
  const row = (id: string, decision: string, apollo: string, hamilton: string, result: Verdict) => rows.push({ id, decision, apollo, hamilton, result });

  row("took_work", "Took on work while a slot was free",
    `${real.length} jobs got a slot`, `${startedAtOnce} tasks started the moment they arrived`,
    real.length === startedAtOnce ? "match" : "differs");

  row("capacity", "Most work running at once",
    `${maxBusy(run)} of ${slots} slots`, `${ham.maxRunning} of ${ham.capacity} agents`,
    maxBusy(run) === ham.maxRunning ? "match" : "differs");

  if (!overflowed && !queued) {
    row("overflow", "What happened when work outran the slots", "It never did: a slot was always free", "It never did: an agent was always free", "match");
  } else {
    const apolloSide = overflowed ? `Alarm ${run.alarm!.code}, then a restart` : "Nothing: a slot was always free";
    const hamSide = hamAlarms.length
      ? `Alarm ${hamAlarms.map((a) => a.code).join(", ")} (${hamAlarms[0]!.level})`
      : queued ? "Made the extra work wait. No alarm: it was not more important than the work running" : "Nothing: an agent was always free";
    row("overflow", "What happened when one more job arrived and nothing was free", apolloSide, hamSide,
      overflowed === (hamAlarms.length > 0) ? "match" : "differs");
  }

  row("lost", "Work lost",
    overflowed ? `${cleared} job${cleared === 1 ? "" : "s"} cleared by the restart` : "None",
    `${ham.tasksLost} tasks lost`,
    cleared === 0 && ham.tasksLost === 0 ? "match" : "on_purpose");

  // The program's own background jobs reappear after a restart, so "recovered" means: the restart happened and cleared the slots.
  const apolloIdle = overflowed ? !!run.restart : true;
  row("recovered", "Where it ended up",
    apolloIdle ? (run.restart ? `Every slot free ${(run.restart.cyclesAfterAlarm * 11.72 / 1000).toFixed(1)} ms after the alarm` : "Every slot free") : "Slots still in use",
    ham.finishedAllAt !== null ? "Every task finished, every agent free" : "Work still unfinished",
    apolloIdle && ham.finishedAllAt !== null ? "match" : "differs");
  return rows;
}

export const ASSUMPTIONS = [
  "Each key interrupt in the emulator asks the real Executive for a job (CHARIN). Each of those jobs becomes one agent task that arrives at the same moment. A few background jobs the program starts on its own are included, so task counts can be a little above the key presses.",
  "The program's own priority number is translated to HAMILTON's three classes: 24 and up critical, 12 to 23 normal, below 12 can wait. The keyboard job is 12, so nearly every task here is normal. Two background jobs the program starts by itself (priority 11 and 1) show up as can-wait.",
  "How long each job lasted comes from the emulator's slots, to within 50 cycles (0.6 ms). Jobs the restart cleared, and the request that raised the alarm, never finished, so they are given the typical job length.",
  "In a few readings a slot shows a priority word of 03304 or 20000 (priority 1 or 8) instead of the keyboard's 30110. We do not know why (it may be a reading taken while the Executive was rewriting the slot). They are shown as read, titled by their priority only.",
  "HAMILTON runs with 8 agents, because the real program has 8 job slots (this is read from its source, not assumed).",
  "One agent per slot. HAMILTON's clock is the emulator's cycle count, with aging and the silence rule turned off, since the whole run lasts a few milliseconds.",
];

export function buildComparison(data: EmulatorData): { about: string; assumptions: string[]; runs: Comparison[] } {
  return {
    about: "HAMILTON's real engine, given the same load the real Apollo 11 software saw, translated into agent tasks. Generated by apps/apollo/src/referee/build-comparison.ts.",
    assumptions: ASSUMPTIONS,
    runs: data.runs.map((run) => {
      const tasks = translate(run);
      const hamilton = runHamilton(tasks, data.slotsInTheProgram);
      return { id: run.id, params: run.params, tasks, hamilton, scoreboard: scoreboard(run, tasks, hamilton, data.slotsInTheProgram) };
    }),
  };
}
