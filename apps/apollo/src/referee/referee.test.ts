import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildComparison } from "./compare.js";
import { apolloAt, hamiltonAt, summarize } from "./derive.js";
import { apolloPriorityNumber, hamiltonClassFor, translate } from "./translate.js";
import type { ComparisonData, EmulatorData } from "./types.js";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "referee");
const data = JSON.parse(readFileSync(join(dir, "emulator-runs.json"), "utf8")) as EmulatorData;
const committed = JSON.parse(readFileSync(join(dir, "comparison.json"), "utf8")) as ComparisonData;
const built = buildComparison(data);

describe("Referee data integrity (the recordings are what they claim)", () => {
  it("every run that raised an alarm shows 1202 in the alarm register and all slots full just before", () => {
    for (const r of data.runs.filter((x) => x.alarm)) {
      expect(r.alarm!.code).toBe("1202");
      expect(r.alarm!.failreg).toContain("1202");
      const before = [...r.samples].reverse().find((s) => s.c <= r.alarm!.cycle)!;
      expect(before.busy.length).toBe(data.slotsInTheProgram);
      expect(r.restart).not.toBeNull();
    }
  });
  it("runs without an alarm never show 1202 and never fill every slot", () => {
    for (const r of data.runs.filter((x) => !x.alarm)) {
      for (const s of r.samples) {
        expect(s.failreg.some((f) => f.endsWith("1202"))).toBe(false);
        expect(s.busy.length).toBeLessThan(data.slotsInTheProgram);
      }
    }
  });
  it("sample times only move forward", () => {
    for (const r of data.runs) for (let i = 1; i < r.samples.length; i++) expect(r.samples[i]!.c).toBeGreaterThanOrEqual(r.samples[i - 1]!.c);
  });
});

describe("Translation", () => {
  it("is deterministic", () => {
    for (const r of data.runs) expect(translate(r)).toEqual(translate(r));
  });
  it("maps the program's priority numbers the way the page says", () => {
    expect(apolloPriorityNumber("30110")).toBe(12);
    expect(apolloPriorityNumber("27110")).toBe(11);
    expect(hamiltonClassFor(12)).toBe("normal");
    expect(hamiltonClassFor(11)).toBe("can_wait");
    expect(hamiltonClassFor(24)).toBe("critical");
  });
  it("adds exactly one refused request to runs that overflowed, and none otherwise", () => {
    for (const r of data.runs) expect(translate(r).filter((t) => t.overflowRequest).length).toBe(r.alarm ? 1 : 0);
  });
});

describe("HAMILTON side", () => {
  it("the committed comparison.json equals a fresh rebuild (rerun `pnpm --filter apollo referee:build` if this fails)", () => {
    expect(JSON.parse(JSON.stringify(built))).toEqual(committed);
  });
  it("never runs more tasks than agents, and loses nothing", () => {
    for (const c of built.runs) {
      expect(c.hamilton.maxRunning).toBeLessThanOrEqual(c.hamilton.capacity);
      expect(c.hamilton.tasksLost).toBe(0);
      expect(c.hamilton.finishedAllAt).not.toBeNull();
    }
  });
  it("events are in time order, tasks start no earlier than they arrive, and every task finishes once", () => {
    for (const c of built.runs) {
      const arrive = new Map(c.tasks.map((t) => [t.id, t.arriveCycle]));
      let last = -1;
      for (const e of c.hamilton.events) {
        expect(e.c).toBeGreaterThanOrEqual(last);
        last = e.c;
        if (e.kind === "start") expect(e.c).toBeGreaterThanOrEqual(arrive.get(e.taskId)!);
      }
      const fin = c.hamilton.events.filter((e) => e.kind === "finish").map((e) => (e as { taskId: string }).taskId);
      expect(new Set(fin).size).toBe(fin.length);
      expect(fin.length).toBe(c.tasks.length);
    }
  });
});

describe("Scoreboard", () => {
  it("runs with no overflow match on every row", () => {
    for (const c of built.runs.filter((x) => !data.runs.find((r) => r.id === x.id)!.alarm && x.hamilton.maxWaiting === 0)) {
      expect(c.scoreboard.every((r) => r.result === "match")).toBe(true);
    }
  });
  it("overflow runs record the overflow row's verdict from the data, and 'work lost' is never a silent match when jobs were cleared", () => {
    for (const c of built.runs) {
      const r = data.runs.find((x) => x.id === c.id)!;
      const lost = c.scoreboard.find((x) => x.id === "lost")!;
      const cleared = c.tasks.filter((t) => !t.overflowRequest && t.apolloOutcome === "cleared by the restart").length;
      expect(lost.result).toBe(cleared === 0 ? "match" : "on_purpose");
      if (r.alarm) expect(c.scoreboard.find((x) => x.id === "overflow")!.apollo).toContain(r.alarm.code);
    }
  });
});

describe("What the page shows at a moment", () => {
  it("shows all slots full at the alarm and cleared jobs after it", () => {
    const r = data.runs.find((x) => x.alarm)!;
    const v = apolloAt(r, r.alarm!.cycle, data.slotsInTheProgram);
    expect(v.slots.every((s) => !s.free)).toBe(true);
    expect(v.alarmRaised).toBe(true);
    expect(v.slots.every((s) => s.afterRestart !== "")).toBe(true);
  });
  it("HAMILTON view never shows more running than agents", () => {
    for (const c of built.runs) for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const end = data.runs.find((x) => x.id === c.id)!.endCycle;
      expect(hamiltonAt(c, end * t, c.hamilton.capacity).running.length).toBeLessThanOrEqual(c.hamilton.capacity);
    }
  });
  it("summary counts add up", () => {
    for (const c of built.runs) {
      const s = summarize(c.scoreboard);
      expect(s.match + s.differs + s.onPurpose).toBe(s.total);
    }
  });
});
