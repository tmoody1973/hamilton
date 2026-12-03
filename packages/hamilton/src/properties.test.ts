// The eight promises from docs/brief.md, each as a property test.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { Hamilton } from "./hamilton.js";
import { runSim, type SimCrash, type SimTask } from "./sim.js";
import type { Priority } from "./types.js";

const AGENT_NAMES = ["A", "B", "C", "D"];

const priority = fc.constantFrom<Priority>("critical", "normal", "can_wait");

const scenario = fc
  .record({
    capacity: fc.integer({ min: 1, max: 4 }),
    agentCount: fc.integer({ min: 1, max: 4 }),
    tasks: fc.array(
      fc.record({
        priority,
        stepCount: fc.integer({ min: 0, max: 4 }),
        arriveAt: fc.integer({ min: 0, max: 15 }),
      }),
      { minLength: 1, maxLength: 12 },
    ),
    crashes: fc.array(
      fc.record({
        agent: fc.integer({ min: 0, max: 3 }),
        tick: fc.integer({ min: 0, max: 60 }),
        downTicks: fc.integer({ min: 1, max: 25 }),
        when: fc.constantFrom<"before_save" | "after_save">("before_save", "after_save"),
      }),
      { maxLength: 4 },
    ),
  })
  .map((s) => {
    const agents = AGENT_NAMES.slice(0, s.agentCount);
    const tasks: SimTask[] = s.tasks.map((t, i) => ({
      id: `t${i}`,
      title: `Task ${i}`,
      priority: t.priority,
      steps: Array.from({ length: t.stepCount }, (_, k) => `s${k}`),
      arriveAt: t.arriveAt,
    }));
    const crashes: SimCrash[] = s.crashes.map((c) => ({ ...c, agent: agents[c.agent % agents.length]! }));
    return { capacity: s.capacity, agents, tasks, crashes };
  });

const RUNS = { numRuns: 60 };

describe("properties", () => {
  it("P1 critical work finishes (and P6 nothing waits forever): every task completes for any arrivals, slot limit and crash points", () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const h = new Hamilton({ path: ":memory:", capacity: s.capacity });
        const r = runSim(h, { agents: s.agents, tasks: s.tasks, crashes: s.crashes, maxTicks: 3000 });
        for (const t of s.tasks.filter((t) => t.priority === "critical")) {
          expect(r.doneAtTick[t.id], `critical ${t.id} unfinished`).toBeDefined();
        }
        expect(r.allDone).toBe(true);
        h.close();
      }),
      RUNS,
    );
  });

  it("P2 nothing is lost, P5 one owner at a time: checked after every tick", () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const h = new Hamilton({ path: ":memory:", capacity: s.capacity });
        runSim(h, {
          agents: s.agents,
          tasks: s.tasks,
          crashes: s.crashes,
          maxTicks: 3000,
          onTick: (tick) => {
            const tasks = h.listTasks();
            expect(tasks.length).toBe(s.tasks.filter((t) => t.arriveAt <= tick).length);
            for (const t of tasks) {
              expect(["waiting", "running", "paused", "held", "done"]).toContain(t.status);
              // Running means exactly one owner; anything else means none.
              expect(t.owner !== null).toBe(t.status === "running");
            }
            const running = tasks.filter((t) => t.status === "running");
            expect(running.length).toBeLessThanOrEqual(s.capacity);
            const owners = running.map((t) => t.owner);
            expect(new Set(owners).size).toBe(owners.length);
          },
        });
        h.close();
      }),
      RUNS,
    );
  });

  it("P3 resume never goes backward: a task's completed steps only ever grow", () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const h = new Hamilton({ path: ":memory:", capacity: s.capacity });
        const seen = new Map<string, string[]>();
        runSim(h, {
          agents: s.agents,
          tasks: s.tasks,
          crashes: s.crashes,
          maxTicks: 3000,
          onTick: () => {
            for (const t of h.listTasks()) {
              const before = seen.get(t.id) ?? [];
              expect(t.completedSteps.slice(0, before.length)).toEqual(before);
              seen.set(t.id, t.completedSteps);
            }
          },
        });
        h.close();
      }),
      RUNS,
    );
  });

  it("P7 finished steps never repeat: no saved step is ever run again, even after crashes", () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const h = new Hamilton({ path: ":memory:", capacity: s.capacity });
        const r = runSim(h, { agents: s.agents, tasks: s.tasks, crashes: s.crashes, maxTicks: 3000 });
        expect(r.repeatedSaved).toBe(0);
        h.close();
      }),
      RUNS,
    );
  });

  it("P4 priority order holds: a started task is never less important than another open task", () => {
    const ops = fc.array(
      fc.oneof(
        fc.record({ kind: fc.constant("add" as const), priority, dt: fc.integer({ min: 0, max: 600_000 }) }),
        fc.record({ kind: fc.constant("ask" as const), agent: fc.integer({ min: 0, max: 3 }), dt: fc.integer({ min: 0, max: 600_000 }) }),
      ),
      { minLength: 1, maxLength: 40 },
    );
    fc.assert(
      fc.property(ops, (list) => {
        const h = new Hamilton({ path: ":memory:", capacity: 4, silenceMs: 10 ** 12 });
        let now = 0;
        let n = 0;
        for (const op of list) {
          now += op.dt;
          if (op.kind === "add") {
            h.addTask({ id: `t${n++}`, title: "x", priority: op.priority }, now);
            continue;
          }
          const name = AGENT_NAMES[op.agent]!;
          const open = h
            .listTasks()
            .filter((t) => ["waiting", "paused", "held"].includes(t.status) && t.reservedFor === null)
            .map((t) => ({ id: t.id, eff: h.effectivePriority(t, now), seq: t.seq }));
          const holding = h.listTasks().some((t) => t.status === "running" && t.owner === name);
          const res = h.nextTask(name, now);
          if (res.kind === "task" && !holding && open.length > 0) {
            const chosen = open.find((o) => o.id === res.task.id);
            if (chosen) {
              for (const o of open) {
                expect(chosen.eff >= o.eff).toBe(true);
                if (chosen.eff === o.eff) expect(chosen.seq <= o.seq).toBe(true);
              }
            }
          }
        }
        h.close();
      }),
      RUNS,
    );
  });

  it("P8 the board survives HAMILTON: reopening the database gives an identical board", () => {
    fc.assert(
      fc.property(scenario, fc.integer({ min: 1, max: 60 }), (s, stopAt) => {
        const dir = mkdtempSync(join(tmpdir(), "hamilton-prop-"));
        const path = join(dir, "board.db");
        const h = new Hamilton({ path, capacity: s.capacity });
        const r = runSim(h, { agents: s.agents, tasks: s.tasks, crashes: s.crashes, maxTicks: stopAt });
        const now = r.ticks * 10_000;
        const before = JSON.stringify(h.getBoard(now));
        h.close();
        const again = new Hamilton({ path });
        expect(JSON.stringify(again.getBoard(now))).toBe(before);
        again.close();
      }),
      { numRuns: 25 },
    );
  });

  it("a damaged save point is never resumed from", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 6 }), fc.integer({ min: 0, max: 5 }), (steps, damageAfter) => {
        const h = new Hamilton({ path: ":memory:", capacity: 1 });
        h.addTask({ id: "1", title: "work", priority: "normal" }, 0);
        h.nextTask("A", 0);
        const ids = Array.from({ length: steps }, (_, i) => `s${i}`);
        ids.forEach((id, i) => h.saveProgress("A", "1", { stepId: id, stepName: id, commit: `c${i}` }, 1000 + i));
        const damaged = h.corruptLatestSavePoint("1");
        expect(damaged).toBe(true);
        h.sweep(10 * 60_000);
        const w = h.whereWasI("A", 10 * 60_000 + 1);
        expect(w.kind).toBe("resume");
        if (w.kind === "resume") {
          expect(w.completedSteps).toEqual(ids.slice(0, steps - 1));
          expect(w.completedSteps).not.toContain(ids[steps - 1]);
        }
        expect(h.getBoard(11 * 60_000).alarms.map((a) => a.code)).toEqual([1107]);
        void damageAfter;
        h.close();
      }),
      RUNS,
    );
  });

  it("after 1105, nextTask gives that agent nothing before the hold ends", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 29_999 }), fc.integer({ min: 0, max: 1_000_000 }), (wait, start) => {
        const h = new Hamilton({ path: ":memory:", capacity: 2, silenceMs: 10 ** 12 });
        h.addTask({ id: "1", title: "x", priority: "normal" }, start);
        h.reportOverload("A", "", "rate_limit", start);
        expect(h.nextTask("A", start + wait).kind).toBe("none");
        expect(h.nextTask("A", start + 30_000).kind).toBe("task");
        h.close();
      }),
      RUNS,
    );
  });

  it("off mode hands out in arrival order and never raises an alarm", () => {
    fc.assert(
      fc.property(fc.array(priority, { minLength: 1, maxLength: 10 }), (ps) => {
        const h = new Hamilton({ path: ":memory:", capacity: 1 });
        h.setMode("off", 0);
        ps.forEach((p, i) => h.addTask({ id: `t${i}`, title: "x", priority: p }, i));
        const order: string[] = [];
        for (let i = 0; i < ps.length; i++) {
          const n = h.nextTask("A", 100 + i);
          if (n.kind !== "task") break;
          order.push(n.task.id);
          h.saveProgress("A", n.task.id, { stepId: "done", stepName: "done" }, 100 + i);
        }
        expect(order).toEqual(ps.map((_, i) => `t${i}`));
        expect(h.getBoard(1000).alarms).toHaveLength(0);
        h.close();
      }),
      RUNS,
    );
  });
});

describe("property: work that cannot pause anything waits, and says so once", () => {
  it("any flood behind a full set of critical tasks raises exactly one 1202 and loses nothing", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 5 }), fc.array(priority, { minLength: 1, maxLength: 20 }), (capacity, flood) => {
        const h = new Hamilton({ path: ":memory:", capacity });
        for (let i = 0; i < capacity; i++) {
          h.addTask({ id: `run${i}`, title: `Running ${i}`, priority: "critical" }, i);
          h.nextTask(`A${i}`, i);
        }
        flood.forEach((p, i) => h.addTask({ id: `w${i}`, title: `Waiting ${i}`, priority: p }, 100 + i));
        const board = h.getBoard(200);
        const alarms = board.alarms.filter((a) => a.code === 1202);
        expect(alarms).toHaveLength(1);
        expect(board.tasks.filter((t) => t.status === "running")).toHaveLength(capacity);
        expect(board.tasks.filter((t) => t.status === "waiting")).toHaveLength(flood.length);
        h.close();
      }),
      RUNS,
    );
  });
});

describe("property: the waiting 1202 resets when the overload is over", () => {
  it("k separate overloads, each drained to an idle board, raise exactly k waiting 1202s", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 4 }), fc.array(fc.integer({ min: 1, max: 6 }), { minLength: 1, maxLength: 5 }), (capacity, floods) => {
        const h = new Hamilton({ path: ":memory:", capacity });
        const agents = Array.from({ length: capacity }, (_, i) => `A${i}`);
        let t = 0, n = 0;
        for (const extra of floods) {
          // Fill every agent with normal work, then add more normal work that cannot pause anything.
          for (const a of agents) { h.addTask({ id: `r${n}`, title: `Running ${n++}`, priority: "normal" }, ++t); h.nextTask(a, t); }
          for (let i = 0; i < extra; i++) h.addTask({ id: `w${n}`, title: `Waiting ${n++}`, priority: "normal" }, ++t);
          // Drain: every agent finishes what it holds and keeps taking work until the board is empty.
          for (let guard = 0; guard < 200; guard++) {
            const running = h.getBoard(t).tasks.filter((x) => x.status === "running");
            if (running.length === 0 && h.getBoard(t).tasks.every((x) => x.status === "done")) break;
            for (const r of running) h.saveProgress(r.owner!, r.id, { stepId: "done", stepName: "done" }, ++t);
            for (const a of agents) h.nextTask(a, ++t);
          }
          expect(h.getBoard(t).tasks.every((x) => x.status === "done")).toBe(true);
        }
        const waiting1202 = h.getBoard(t).alarms.filter((a) => a.code === 1202 && a.sentence.includes("must wait"));
        expect(waiting1202).toHaveLength(floods.length);
        h.close();
      }),
      RUNS,
    );
  });
});
