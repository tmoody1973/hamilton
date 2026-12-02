import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hamilton, runSim, type SimCrash, type SimTask, type TaskInput } from "hamilton";

export interface RunHooks {
  /** Called after every tick with the live engine, e.g. to record frames. */
  onTick?: (h: Hamilton, tick: number, now: number) => void;
  /** Called once at the end, before the engine closes. */
  onFinish?: (h: Hamilton, ticks: number, now: number) => void;
}

import { expandAttacks } from "./scenario.js";
import type { Attack, Check, RunResult, Scenario } from "./types.js";

const stepIds = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`);

/** The garbled task bad_data sends. The board must refuse it. */
export const GARBLED = { id: "", title: "\u0000\u0000", priority: "urgent" } as unknown as TaskInput;

export function runScenario(scenario: Scenario, hamiltonOn: boolean, hooks: RunHooks = {}): RunResult {
  const dir = mkdtempSync(join(tmpdir(), "simsup-"));
  const h = new Hamilton({ path: join(dir, "board.db"), capacity: scenario.capacity });
  try {
    if (!hamiltonOn) h.setMode("off", 0);
    const attacks = expandAttacks(scenario);

    const tasks: SimTask[] = scenario.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      steps: stepIds(t.steps),
      arriveAt: t.arriveAt ?? 0,
    }));
    const crashes: SimCrash[] = [];
    for (const a of attacks) {
      if (a.type === "flood") {
        for (let i = 0; i < a.count; i++) {
          tasks.push({
            id: `${a.idPrefix ?? "flood"}-${i + 1}`,
            title: `Routine task ${i + 1}`,
            priority: a.priority,
            steps: stepIds(a.steps ?? 2),
            arriveAt: a.at,
          });
        }
      } else if (a.type === "urgent") {
        tasks.push({ id: a.id, title: a.title, priority: "critical", steps: stepIds(a.steps ?? 2), arriveAt: a.at });
      } else if (a.type === "crash") {
        crashes.push({
          agent: a.agent,
          tick: a.at,
          downTicks: a.downTicks ?? 15,
          when: a.when ?? "after_save",
          ...(a.step ? { step: a.step } : {}),
          ...(a.taskId ? { taskId: a.taskId } : {}),
        });
      }
    }

    const engineAttacks = attacks.filter(
      (a): a is Extract<Attack, { type: "bad_data" | "bad_save" | "rate_limit" | "kill_hamilton" }> =>
        a.type === "bad_data" || a.type === "bad_save" || a.type === "rate_limit" || a.type === "kill_hamilton",
    );
    const pending = new Set(engineAttacks);
    let rejected = 0;
    let badDataSent = 0;

    const report = runSim(h, {
      agents: scenario.agents,
      tasks,
      crashes,
      maxTicks: 4000,
      onTick: (tick, now) => hooks.onTick?.(h, tick, now),
      beforeTick: (tick, now) => {
        for (const a of [...pending]) {
          if (tick < a.at) continue;
          if (a.type === "bad_data") {
            badDataSent++;
            if (!h.addTask({ ...GARBLED }, now).ok) rejected++;
            pending.delete(a);
          } else if (a.type === "rate_limit") {
            h.reportOverload(a.agent, "too many requests", "rate_limit", now);
            pending.delete(a);
          } else if (a.type === "kill_hamilton") {
            h.restart();
            pending.delete(a);
          } else if (a.type === "bad_save") {
            const target =
              a.taskId ?? h.listTasks().find((t) => t.status !== "done" && t.completedSteps.length > 0)?.id;
            // If nothing has a save point yet, try again next tick.
            if (target && h.corruptLatestSavePoint(target)) pending.delete(a);
          }
        }
      },
    });

    hooks.onFinish?.(h, report.ticks, report.ticks * 10_000);
    const alarms = h.getBoard(report.ticks * 10_000).alarms.map((x) => x.code);
    const criticalLatency: Record<string, number> = {};
    for (const t of tasks.filter((t) => t.priority === "critical")) {
      const done = report.doneAtTick[t.id];
      criticalLatency[t.id] = done === undefined ? Infinity : done - t.arriveAt;
    }

    const result: RunResult = {
      scenario: scenario.name,
      hamilton: hamiltonOn ? "on" : "off",
      ticks: report.ticks,
      allDone: report.allDone,
      criticalLatency,
      alarms,
      rejected,
      repeatedSaved: report.repeatedSaved,
      repeatedAny: report.repeatedAny,
      maxRunning: report.maxRunning,
      unapplied: [...pending].map((a) => a.type),
      checks: [],
    };
    result.checks = hamiltonOn ? evaluate(scenario, result, badDataSent, tasks.length) : [];
    return result;
  } finally {
    h.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

function evaluate(s: Scenario, r: RunResult, badDataSent: number, taskCount: number): Check[] {
  const checks: Check[] = [];
  const add = (name: string, pass: boolean, detail: string) => checks.push({ name, pass, detail });

  if (s.expect.allDone !== false) add("Every task finishes", r.allDone, r.allDone ? `all ${taskCount} done in ${r.ticks} ticks` : "some tasks never finished");
  add("A saved step never runs twice", r.repeatedSaved === 0, `${r.repeatedSaved} repeats`);
  add("Never more agents working than slots", r.maxRunning <= s.capacity, `peak ${r.maxRunning} of ${s.capacity}`);
  add("Every attack landed", r.unapplied.length === 0, r.unapplied.length ? `never applied: ${r.unapplied.join(", ")}` : "all applied");
  for (const code of s.expect.alarms ?? []) {
    add(`Alarm ${String(code).padStart(4, "0")} raised`, r.alarms.includes(code), `raised: ${r.alarms.join(", ") || "none"}`);
  }
  if (s.expect.rejected !== undefined) {
    add("Garbled tasks refused", r.rejected === s.expect.rejected && badDataSent === s.expect.rejected, `${r.rejected} of ${badDataSent} refused`);
  }
  if (s.expect.criticalWithin !== undefined) {
    const worst = Math.max(0, ...Object.values(r.criticalLatency));
    add(`Critical work done within ${s.expect.criticalWithin} ticks`, worst <= s.expect.criticalWithin, `slowest took ${worst === Infinity ? "forever" : worst}`);
  }
  return checks;
}
