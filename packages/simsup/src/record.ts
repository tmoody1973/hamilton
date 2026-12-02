import type { Frame, Recording, RunRecording } from "hamilton";
import { runScenario } from "./runner.js";
import type { Scenario } from "./types.js";

const TICK_MS = 10_000;

function recordRun(scenario: Scenario, on: boolean): RunRecording {
  const frames: Frame[] = [];
  const box: { tail?: Pick<RunRecording, "alarms" | "log" | "mode" | "capacity"> } = {};
  runScenario(scenario, on, {
    onTick: (h, tick, now) => {
      const b = h.getBoard(now);
      frames.push({
        tick,
        now,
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
      });
    },
    onFinish: (h, _ticks, now) => {
      const b = h.getBoard(now);
      box.tail = { alarms: b.alarms, log: b.log, mode: b.mode, capacity: b.capacity };
    },
  });
  if (!box.tail) throw new Error("Run produced no board");
  return { ...box.tail, frames };
}

/** Run a scenario with HAMILTON on and off and capture every tick. */
export function recordScenario(scenario: Scenario): Recording {
  return {
    name: scenario.name,
    description: scenario.description,
    tickMs: TICK_MS,
    runs: { on: recordRun(scenario, true), off: recordRun(scenario, false) },
  };
}
