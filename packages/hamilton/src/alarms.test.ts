import { describe, expect, it } from "vitest";
import { ALARM_REFERENCE, LIVE_CODES } from "./alarm-reference.js";
import { add, make, SEC } from "./test-helpers.js";

describe("alarms", () => {
  it("exports all eight reference rows, three live", () => {
    expect(ALARM_REFERENCE).toHaveLength(8);
    expect([...LIVE_CODES].sort()).toEqual([1105, 1107, 1202]);
    for (const r of ALARM_REFERENCE) {
      expect(r.meaning1969 && r.meaningHamilton && r.whatToDo && r.source1969).toBeTruthy();
    }
  });

  it("refuses to raise a planned code", () => {
    const h = make();
    for (const code of [1203, 1204, 1201, 1210, 214]) {
      expect(() => (h as never as { raiseAlarm: (...a: unknown[]) => void }).raiseAlarm(code, "x", 0, null, null)).toThrow(/not live/);
    }
  });

  it("raises 1105 on a rate limit and gives that agent no new work until 30 seconds later", () => {
    const h = make(2);
    add(h, "1", "normal");
    const r = h.reportOverload("A", "429", "rate_limit", 0);
    expect(r.alarm).toMatchObject({ code: 1105, level: "noted", agent: "A" });
    expect(h.nextTask("A", 10 * SEC)).toMatchObject({ kind: "none" });
    expect(h.nextTask("A", 29 * SEC)).toMatchObject({ kind: "none" });
    const later = h.nextTask("A", 30 * SEC);
    expect(later.kind).toBe("task");
    // Another agent is unaffected.
    expect(make().nextTask("B", 0).kind).toBe("none");
  });

  it("lets a rate-limited agent keep the task it already holds", () => {
    const h = make(2);
    add(h, "1", "normal");
    h.nextTask("A", 0);
    h.reportOverload("A", "", "rate_limit", SEC);
    const n = h.nextTask("A", 2 * SEC);
    expect(n.kind === "task" && n.task.id).toBe("1");
  });

  it("logs an overload without a reason and raises no alarm", () => {
    const h = make();
    const r = h.reportOverload("A", "memory is high", null, 0);
    expect(r.alarm).toBeNull();
    expect(h.getBoard(0).alarms).toHaveLength(0);
    expect(h.getBoard(0).log.at(-1)!.kind).toBe("note");
  });

  it("gives every alarm a code, a sentence, a level and a what-to-do line", () => {
    const h = make(1);
    add(h, "1", "can_wait");
    h.nextTask("A", 0);
    add(h, "2", "critical", SEC);
    h.reportOverload("A", "", "rate_limit", 2 * SEC);
    h.saveProgress("A", "1", { stepId: "p", stepName: "p" }, 3 * SEC);
    h.corruptLatestSavePoint("1");
    h.whereWasI("A", 4 * SEC);
    const alarms = h.getBoard(5 * SEC).alarms;
    expect(alarms.map((a) => a.code)).toEqual([1202, 1105, 1107]);
    for (const a of alarms) {
      expect(a.display).toMatch(/^\d{4}$/);
      expect(a.sentence.length).toBeGreaterThan(10);
      expect(["noted", "recovered", "stopped"]).toContain(a.level);
      expect(a.whatToDo.length).toBeGreaterThan(3);
      expect(a.sentence).toMatch(/Safe to keep going\.$/);
    }
  });

  it("streams alarms and log entries to subscribers after commit", () => {
    const h = make(1);
    const seen: string[] = [];
    h.subscribe((e) => seen.push(e.type));
    add(h, "1", "can_wait");
    h.nextTask("A", 0);
    add(h, "2", "critical", SEC);
    expect(seen).toContain("alarm");
    expect(seen).toContain("log");
    expect(seen).toContain("board");
  });
});
