import { describe, expect, it } from "vitest";
import { add, make, MIN, SEC } from "./test-helpers.js";

function started(capacity = 2) {
  const h = make(capacity);
  add(h, "1", "normal", 0, "Add login tests");
  h.nextTask("A", 0);
  return h;
}

describe("save-and-resume", () => {
  it("records saved steps and reports them", () => {
    const h = started();
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan written", commit: "c1" }, SEC);
    h.saveProgress("A", "1", { stepId: "tests", stepName: "tests written", commit: "c2" }, 2 * SEC);
    const w = h.whereWasI("A", 3 * SEC);
    expect(w).toMatchObject({ kind: "resume", completedSteps: ["plan", "tests"] });
    expect(w.kind === "resume" && w.savePoint).toMatchObject({ stepId: "tests", commit: "c2" });
  });

  it("refuses a save from an agent that does not hold the task", () => {
    const h = started();
    const r = h.saveProgress("B", "1", { stepId: "plan", stepName: "x" }, SEC);
    expect(r.ok).toBe(false);
    expect(h.getTask("1")!.completedSteps).toEqual([]);
  });

  it("ignores a repeated save of the same step", () => {
    const h = started();
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan", commit: "c1" }, SEC);
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan again", commit: "c9" }, 2 * SEC);
    expect(h.getTask("1")!.completedSteps).toEqual(["plan"]);
    expect(h.getTask("1")!.savePoint!.commit).toBe("c1");
  });

  it("marks the task done on step 'done' and frees the slot", () => {
    const h = started(1);
    add(h, "2", "normal");
    h.saveProgress("A", "1", { stepId: "done", stepName: "done" }, SEC);
    expect(h.getTask("1")!.status).toBe("done");
    const n = h.nextTask("B", 2 * SEC);
    expect(n.kind === "task" && n.task.id).toBe("2");
  });

  it("holds a task after 2 minutes of silence, with its save point intact", () => {
    const h = started();
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan", commit: "c1" }, SEC);
    h.sweep(2 * MIN); // A has been silent for 1:59, not yet 2 minutes
    expect(h.getTask("1")!.status).toBe("running");
    h.sweep(SEC + 2 * MIN);
    const t = h.getTask("1")!;
    expect(t).toMatchObject({ status: "held", owner: null, lastOwner: "A" });
    expect(t.completedSteps).toEqual(["plan"]);
    expect(h.getBoard(3 * MIN).log.some((l) => l.kind === "crashed")).toBe(true);
  });

  it("lets a new session of the same agent pick up where it left off", () => {
    const h = started();
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan", commit: "c1" }, SEC);
    h.sweep(5 * MIN);
    const w = h.whereWasI("A", 5 * MIN + SEC);
    expect(w).toMatchObject({ kind: "resume", completedSteps: ["plan"] });
    expect(h.getTask("1")).toMatchObject({ status: "running", owner: "A" });
  });

  it("lets another agent take a held task and skip finished steps", () => {
    const h = started();
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan", commit: "c1" }, SEC);
    const n = h.nextTask("B", 5 * MIN);
    expect(n).toMatchObject({ kind: "task", completedSteps: ["plan"] });
    expect(h.whereWasI("A", 6 * MIN)).toEqual({ kind: "fresh" });
  });

  it("says start fresh when there is nothing to resume", () => {
    expect(make().whereWasI("Z", 0)).toEqual({ kind: "fresh" });
  });

  it("discards a damaged save point, raises 1107, and resumes from the last good one", () => {
    const h = started();
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan written", commit: "c1" }, SEC);
    h.saveProgress("A", "1", { stepId: "tests", stepName: "tests written", commit: "c2" }, 2 * SEC);
    expect(h.corruptLatestSavePoint("1")).toBe(true);
    h.sweep(10 * MIN);
    const w = h.whereWasI("A", 10 * MIN + SEC);
    expect(w).toMatchObject({ kind: "resume", completedSteps: ["plan"] });
    const alarms = h.getBoard(11 * MIN).alarms;
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toMatchObject({ code: 1107, level: "recovered" });
    expect(alarms[0]!.sentence).toContain("plan written");
  });

  it("restarts from the beginning when the first save point is damaged", () => {
    const h = started();
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan", commit: "c1" }, SEC);
    h.corruptLatestSavePoint("1");
    const w = h.whereWasI("A", 2 * SEC);
    expect(w).toMatchObject({ kind: "resume", completedSteps: [], savePoint: null });
    expect(h.getBoard(3 * SEC).alarms[0]!.sentence).toContain("the beginning");
  });

  it("returns false when there is no save point to damage", () => {
    expect(started().corruptLatestSavePoint("1")).toBe(false);
  });

  it("ignores save points when HAMILTON is off, so a crashed task starts over", () => {
    const h = make(1);
    h.setMode("off", 0);
    add(h, "1", "normal");
    h.nextTask("A", 0);
    expect(h.saveProgress("A", "1", { stepId: "plan", stepName: "plan" }, SEC).ok).toBe(true);
    expect(h.getTask("1")!.completedSteps).toEqual([]);
    h.sweep(5 * MIN);
    expect(h.getTask("1")).toMatchObject({ status: "waiting", owner: null });
    expect(h.whereWasI("A", 6 * MIN)).toEqual({ kind: "fresh" });
  });
});
