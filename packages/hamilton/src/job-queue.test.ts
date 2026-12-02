import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Hamilton } from "./hamilton.js";
import { add, make, MIN, SEC } from "./test-helpers.js";

describe("job-queue", () => {
  it("stores a new task as waiting", () => {
    const h = make();
    expect(add(h, "1", "normal").status).toBe("waiting");
  });

  it("rejects bad tasks and changes nothing", () => {
    const h = make();
    add(h, "1", "normal");
    const bad = [
      { id: "", title: "x", priority: "normal" },
      { id: "2", title: "  ", priority: "normal" },
      { id: "3", title: "x".repeat(201), priority: "normal" },
      { id: "4", title: "x", priority: "urgent" },
      { id: "1", title: "dup", priority: "normal" },
      null,
    ];
    for (const b of bad) expect(h.addTask(b as never, 0).ok).toBe(false);
    expect(h.listTasks()).toHaveLength(1);
  });

  it("hands out the highest priority first, ties by arrival", () => {
    const h = make(1);
    add(h, "a", "can_wait");
    add(h, "b", "normal");
    add(h, "c", "normal");
    const n = h.nextTask("A", 0);
    expect(n.kind === "task" && n.task.id).toBe("b");
  });

  it("ages waiting tasks so nothing waits forever", () => {
    const h = make(1);
    add(h, "old", "can_wait", 0);
    add(h, "new", "normal", 25 * MIN);
    // After 25 minutes can_wait has 10 + 50 = 60 against a fresh normal at 50.
    const n = h.nextTask("A", 25 * MIN);
    expect(n.kind === "task" && n.task.id).toBe("old");
  });

  it("adds 1 per 30 seconds waited", () => {
    const h = make();
    const t = add(h, "1", "normal", 0);
    expect(h.effectivePriority(t, 0)).toBe(50);
    expect(h.effectivePriority(t, 90 * SEC)).toBe(53);
  });

  it("gives one agent one task, and one task one agent", () => {
    const h = make(3);
    add(h, "1", "normal");
    add(h, "2", "normal");
    const a1 = h.nextTask("A", 0);
    const a2 = h.nextTask("A", SEC);
    const b = h.nextTask("B", SEC);
    expect(a1.kind === "task" && a1.task.id).toBe("1");
    expect(a2.kind === "task" && a2.task.id).toBe("1");
    expect(b.kind === "task" && b.task.id).toBe("2");
  });

  it("gives nothing when every slot is busy", () => {
    const h = make(1);
    add(h, "1", "normal");
    add(h, "2", "normal");
    h.nextTask("A", 0);
    const b = h.nextTask("B", 0);
    expect(b).toEqual({ kind: "none", reason: "Every slot is busy right now." });
  });

  it("says so when nothing is waiting", () => {
    expect(make().nextTask("A", 0).kind).toBe("none");
  });

  it("hands out in arrival order when HAMILTON is off", () => {
    const h = make(1);
    h.setMode("off", 0);
    add(h, "first", "can_wait");
    add(h, "urgent", "critical");
    const n = h.nextTask("A", 0);
    expect(n.kind === "task" && n.task.id).toBe("first");
  });

  it("restores everything after HAMILTON restarts", () => {
    const dir = mkdtempSync(join(tmpdir(), "hamilton-"));
    const path = join(dir, "board.db");
    const h = new Hamilton({ path, capacity: 2 });
    add(h, "1", "critical");
    add(h, "2", "can_wait");
    h.nextTask("A", 5 * SEC);
    h.saveProgress("A", "1", { stepId: "plan", stepName: "plan written", commit: "abc" }, 6 * SEC);
    const before = JSON.stringify(h.getBoard(10 * SEC));
    h.close();
    const again = new Hamilton({ path });
    expect(JSON.stringify(again.getBoard(10 * SEC))).toBe(before);
    expect(again.capacity).toBe(2);
    again.close();
  });
});
