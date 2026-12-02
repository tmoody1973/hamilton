// Scripted agents that drive the engine on a fake clock. No AI, no network.
// Used by the property tests and by SimSup. Time moves only when this file says so.
import { Hamilton } from "./hamilton.js";
import type { Priority } from "./types.js";

export interface SimTask {
  id: string;
  title: string;
  priority: Priority;
  /** Step ids the agent works through, in order. The agent saves "done" after the last. */
  steps: string[];
  /** Tick at which the task arrives on the board. */
  arriveAt: number;
}

export interface SimCrash {
  /** Agent name, or "*" for whichever agent holds the matching task. */
  agent: string;
  /** The crash happens on the first work step at or after this tick. */
  tick: number;
  /** How many ticks the agent stays silent before a new session starts. */
  downTicks: number;
  /** "before_save": the work was done but never saved. "after_save": saved, then crashed. */
  when: "before_save" | "after_save";
  /** With "after_save": crash only right after saving this step id. */
  step?: string;
  /** Only crash while holding this task. */
  taskId?: string;
}

export interface SimOptions {
  agents: string[];
  tasks: SimTask[];
  crashes?: SimCrash[];
  tickMs?: number;
  maxTicks?: number;
  /** Called at the start of each tick, before agents act. SimSup injects attacks here. */
  beforeTick?: (tick: number, now: number) => void;
  /** Called after each tick, e.g. to check invariants. */
  onTick?: (tick: number, now: number) => void;
}

export interface Execution {
  taskId: string;
  stepId: string;
  agent: string;
  tick: number;
  /** True if the engine already had this step saved when the agent ran it. Must never happen. */
  alreadySaved: boolean;
  /** True if this task's step ran before (by anyone). */
  repeat: boolean;
}

export interface SimReport {
  ticks: number;
  allDone: boolean;
  doneAtTick: Record<string, number>;
  executions: Execution[];
  /** Executions of a step the engine had already saved. Property 7 says this is 0. */
  repeatedSaved: number;
  /** Executions of a step that ran before, saved or not. Counts work lost to crashes. */
  repeatedAny: number;
  maxRunning: number;
  tasksAdded: number;
}

export function runSim(h: Hamilton, opts: SimOptions): SimReport {
  const tickMs = opts.tickMs ?? 10_000;
  const maxTicks = opts.maxTicks ?? 5_000;
  const crashes = [...(opts.crashes ?? [])];
  const stepsOf = new Map(opts.tasks.map((t) => [t.id, t.steps]));
  const added = new Set<string>();
  const doneAtTick: Record<string, number> = {};
  const executions: Execution[] = [];
  const ran = new Set<string>();
  let maxRunning = 0;

  interface A {
    name: string;
    started: boolean;
    cur: string | null;
    downUntil: number;
    /** What this agent did in its own session. Lost in a crash, like a chat's memory. */
    local: Set<string>;
  }
  const agents: A[] = opts.agents.map((name) => ({ name, started: false, cur: null, downUntil: -1, local: new Set() }));

  let tick = 0;
  for (; tick < maxTicks; tick++) {
    const now = tick * tickMs;
    opts.beforeTick?.(tick, now);
    for (const t of opts.tasks) {
      if (!added.has(t.id) && t.arriveAt <= tick) {
        const r = h.addTask({ id: t.id, title: t.title, priority: t.priority }, now);
        if (!r.ok) throw new Error(`sim could not add ${t.id}: ${r.reason}`);
        added.add(t.id);
      }
    }
    h.sweep(now);

    for (const a of agents) {
      if (tick < a.downUntil) continue;

      if (!a.started) {
        a.started = true;
        const w = h.whereWasI(a.name, now);
        a.cur = w.kind === "resume" ? w.task.id : null;
        continue;
      }

      if (a.cur !== null) {
        const t = h.getTask(a.cur);
        if (!t || t.owner !== a.name || t.status !== "running") a.cur = null;
      }

      if (a.cur === null) {
        const n = h.nextTask(a.name, now);
        if (n.kind === "task") a.cur = n.task.id;
        continue;
      }

      // The interrupt line: switch when told to.
      if (h.urgent(a.name, now) !== null) {
        const n = h.nextTask(a.name, now);
        if (n.kind === "task") a.cur = n.task.id;
        continue;
      }

      const task = h.getTask(a.cur)!;
      const steps = stepsOf.get(task.id)!;
      const next = steps.find((s) => !task.completedSteps.includes(s) && !a.local.has(`${task.id}/${s}`));
      if (next === undefined) {
        h.saveProgress(a.name, task.id, { stepId: "done", stepName: "done" }, now);
        doneAtTick[task.id] = tick;
        a.cur = null;
        continue;
      }

      const key = `${task.id}/${next}`;
      executions.push({
        taskId: task.id,
        stepId: next,
        agent: a.name,
        tick,
        alreadySaved: task.completedSteps.includes(next),
        repeat: ran.has(key),
      });
      ran.add(key);
      a.local.add(key);

      const crashIdx = crashes.findIndex(
        (c) =>
          (c.agent === a.name || c.agent === "*") &&
          c.tick <= tick &&
          (!c.taskId || c.taskId === task.id) &&
          (c.when === "before_save" || !c.step || c.step === next),
      );
      const crash = crashIdx >= 0 ? crashes[crashIdx]! : null;
      if (crash && crash.when === "before_save") {
        crashes.splice(crashIdx, 1);
        a.cur = null;
        a.started = false;
        a.local.clear();
        a.downUntil = tick + crash.downTicks;
        continue;
      }
      h.saveProgress(a.name, task.id, { stepId: next, stepName: next, commit: `c-${task.id}-${next}` }, now);
      if (crash && crash.when === "after_save") {
        crashes.splice(crashIdx, 1);
        a.cur = null;
        a.started = false;
        a.local.clear();
        a.downUntil = tick + crash.downTicks;
      }
    }

    const running = h.listTasks().filter((t) => t.status === "running").length;
    maxRunning = Math.max(maxRunning, running);
    opts.onTick?.(tick, now);
    if (added.size === opts.tasks.length && opts.tasks.every((t) => doneAtTick[t.id] !== undefined)) {
      tick++;
      break;
    }
  }

  return {
    ticks: tick,
    allDone: opts.tasks.every((t) => doneAtTick[t.id] !== undefined),
    doneAtTick,
    executions,
    repeatedSaved: executions.filter((e) => e.alreadySaved).length,
    repeatedAny: executions.filter((e) => e.repeat).length,
    maxRunning,
    tasksAdded: added.size,
  };
}
