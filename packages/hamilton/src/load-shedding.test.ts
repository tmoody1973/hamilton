import { describe, expect, it } from "vitest";
import { add, make, MIN, SEC } from "./test-helpers.js";

/** Three agents, three routine tasks running. Returns the engine. */
function busy() {
  const h = make(3);
  add(h, "10", "normal", 0, "Fix sidebar");
  add(h, "11", "normal", 0, "Add tests");
  add(h, "12", "can_wait", 0, "Update the README");
  h.nextTask("A", 0);
  h.nextTask("B", 0);
  h.nextTask("C", 0);
  return h;
}

describe("load-shedding", () => {
  it("reserves the urgent task for the least important running task's agent and raises 1202", () => {
    const h = busy();
    const urgent = add(h, "13", "critical", 10 * SEC, "Fix: login accepts an empty password");
    const board = h.getBoard(10 * SEC);
    expect(h.getTask(urgent.id)!.reservedFor).toBe("C");
    expect(board.alarms).toHaveLength(1);
    expect(board.alarms[0]).toMatchObject({ code: 1202, display: "1202", level: "recovered", agent: "C" });
    expect(board.alarms[0]!.sentence).toContain("Update the README");
  });

  it("answers the interrupt line only for the flagged agent", () => {
    const h = busy();
    add(h, "13", "critical", 10 * SEC);
    expect(h.urgent("C", 11 * SEC)).toBe("Save your work and switch to Task 13");
    expect(h.urgent("A", 11 * SEC)).toBeNull();
  });

  it("includes the switch instruction when the flagged agent saves", () => {
    const h = busy();
    add(h, "13", "critical", 10 * SEC);
    const r = h.saveProgress("C", "12", { stepId: "s1", stepName: "readme drafted", commit: "c1" }, 11 * SEC);
    expect(r).toMatchObject({ ok: true, switchInstruction: "Save your work and switch to Task 13" });
  });

  it("pauses the victim with its save point and gives the agent the urgent task", () => {
    const h = busy();
    h.saveProgress("C", "12", { stepId: "s1", stepName: "readme drafted", commit: "c1" }, 5 * SEC);
    add(h, "13", "critical", 10 * SEC);
    const n = h.nextTask("C", 12 * SEC);
    expect(n.kind === "task" && n.task.id).toBe("13");
    expect(n.kind === "task" && n.pausedTaskId).toBe("12");
    const paused = h.getTask("12")!;
    expect(paused).toMatchObject({ status: "paused", owner: null });
    expect(paused.savePoint?.stepName).toBe("readme drafted");
    expect(h.getTask("13")).toMatchObject({ status: "running", owner: "C", reservedFor: null });
  });

  it("keeps the urgent task away from other agents until the switch", () => {
    const h = busy();
    add(h, "13", "critical", 10 * SEC);
    h.saveProgress("A", "10", { stepId: "done", stepName: "done" }, 11 * SEC);
    const a = h.nextTask("A", 12 * SEC);
    expect(a.kind === "task" && a.task.id).not.toBe("13");
  });

  it("never pauses an equal or more important task", () => {
    const h = make(1);
    add(h, "1", "critical");
    h.nextTask("A", 0);
    add(h, "2", "critical", SEC);
    expect(h.getTask("2")!.reservedFor).toBeNull();
    expect(h.getTask("1")!.status).toBe("running");
    // It waits, and says so once (the 1969 Executive raised 1202 here too).
    const alarms = h.getBoard(SEC).alarms;
    expect(alarms).toHaveLength(1);
    expect(alarms[0]!.code).toBe(1202);
    expect(alarms[0]!.sentence).toContain("must wait");
    expect(alarms[0]!.whatToDo).toContain("nothing is lost");
  });

  it("raises the waiting 1202 once per overload, and again after the overload has ended", () => {
    const h = make(1);
    add(h, "1", "normal");
    h.nextTask("A", 0);
    add(h, "2", "normal", SEC);
    add(h, "3", "normal", 2 * SEC);
    add(h, "4", "can_wait", 3 * SEC);
    expect(h.getBoard(3 * SEC).alarms).toHaveLength(1);
    // Work through everything: the overload ends when an agent is free and nothing waits.
    for (const [id, t] of [["1", 4], ["2", 6], ["3", 8], ["4", 10]] as const) {
      if (id !== "1") h.nextTask("A", (t - 1) * SEC);
      h.saveProgress("A", id, { stepId: "done", stepName: "done" }, t * SEC);
    }
    add(h, "5", "normal", 20 * SEC);
    h.nextTask("A", 20 * SEC);
    add(h, "6", "normal", 21 * SEC);
    expect(h.getBoard(21 * SEC).alarms.filter((a) => a.code === 1202)).toHaveLength(2);
  });

  it("does not raise the waiting 1202 when a more important task can pause something", () => {
    const h = make(1);
    add(h, "1", "can_wait");
    h.nextTask("A", 0);
    add(h, "2", "critical", SEC);
    const a = h.getBoard(SEC).alarms;
    expect(a).toHaveLength(1);
    expect(a[0]!.sentence).toContain("will pause");
  });

  it("does nothing when a slot is free", () => {
    const h = make(2);
    add(h, "1", "can_wait");
    h.nextTask("A", 0);
    add(h, "2", "critical", SEC);
    expect(h.getBoard(SEC).alarms).toHaveLength(0);
    const b = h.nextTask("B", 2 * SEC);
    expect(b.kind === "task" && b.task.id).toBe("2");
  });

  it("picks the lowest effective priority as the victim", () => {
    const h = make(2);
    add(h, "n", "normal");
    add(h, "w", "can_wait");
    h.nextTask("A", 0);
    h.nextTask("B", 0);
    add(h, "x", "critical", SEC);
    expect(h.getTask("x")!.reservedFor).toBe("B");
  });

  it("resumes the paused task once there is room, and never drops it", () => {
    const h = busy();
    add(h, "13", "critical", 10 * SEC);
    h.nextTask("C", 12 * SEC);
    h.saveProgress("C", "13", { stepId: "done", stepName: "done" }, 20 * SEC);
    const n = h.nextTask("C", 21 * SEC);
    // 10 and 11 still run on A and B; the paused README is the only open task.
    expect(n.kind === "task" && n.task.id).toBe("12");
    expect(h.getTask("12")!.status).toBe("running");
  });

  it("releases the reservation when the flagged agent goes silent", () => {
    const h = busy();
    add(h, "13", "critical", 10 * SEC);
    h.nextTask("A", 10 * SEC + 1);
    h.nextTask("B", 10 * SEC + 1);
    h.sweep(10 * SEC + 2 * MIN + 1);
    expect(h.getTask("13")!.reservedFor).toBeNull();
    expect(h.getTask("12")!.status).toBe("held");
  });

  it("raises no alarms and pauses nothing when HAMILTON is off", () => {
    const h = make(1);
    h.setMode("off", 0);
    add(h, "1", "can_wait");
    h.nextTask("A", 0);
    add(h, "2", "critical", SEC);
    expect(h.getBoard(SEC).alarms).toHaveLength(0);
    expect(h.getTask("1")!.status).toBe("running");
    expect(h.urgent("A", SEC)).toBeNull();
  });
});
