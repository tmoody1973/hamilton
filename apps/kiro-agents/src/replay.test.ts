import { describe, expect, it } from "vitest";
import { runReplay, type ReplayResult } from "./replay.js";

const T = 180_000;
const doneTick = (r: ReplayResult, id: string) => r.doneAtTick[id] ?? Infinity;
const repeats = (r: ReplayResult) => r.executions.filter((e) => e.repeat);

describe("replay mode (scripted agents, real MCP tools, real git commits)", () => {
  it("with HAMILTON on: the urgent fix jumps the line, the crashed agent resumes, nothing repeats", async () => {
    const r = await runReplay();
    // Everything finishes: 12 backlog + 30 flood + the urgent task.
    expect(r.board.tasks).toHaveLength(43);
    expect(r.board.tasks.every((t) => t.status === "done")).toBe(true);
    // Two 1202s: the flood waits (nothing running is less important), then the urgent fix pauses routine work.
    expect(r.board.alarms.map((a) => a.code)).toEqual([1202, 1202]);
    expect(r.board.alarms[0]!.sentence).toContain("must wait");
    expect(r.board.alarms[1]!.sentence).toContain("Fix: login accepts an empty password");
    expect(r.board.alarms[1]!.sentence).toContain("Agent C");
    // The urgent fix finishes quickly, well ahead of the flood.
    expect(doneTick(r, "13")).toBeLessThanOrEqual(16);
    // Agent C's new session asked "where was I?" and skipped the two saved steps.
    expect(r.story.some((l) => /Agent C asked "where was I\?" and carried on with Task 13, skipping 2 finished step/.test(l))).toBe(true);
    // The paused task came back, and no step ran twice anywhere.
    expect(repeats(r)).toEqual([]);
    // Save points hold real git commit hashes.
    const sp = r.board.tasks.find((t) => t.id === "13")!.savePoint!;
    expect(sp.commit).toMatch(/^[0-9a-f]{40}$/);
  }, T);

  it("with HAMILTON on and a long crash: the silence rule hands the task to another agent, nothing repeats", async () => {
    const r = await runReplay({ crashDownTicks: 13 });
    expect(r.board.tasks.every((t) => t.status === "done")).toBe(true);
    expect(r.board.log.some((l) => l.kind === "crashed" && l.taskId === "13")).toBe(true);
    const who = new Set(r.executions.filter((e) => e.task === "13").map((e) => e.agent));
    expect(who.size).toBe(2);
    expect(repeats(r)).toEqual([]);
  }, T);

  it("with HAMILTON off: the fix waits in line, no alarm, and the crashed agent starts over", async () => {
    const on = await runReplay();
    const off = await runReplay({ hamiltonOff: true });
    expect(off.board.tasks.every((t) => t.status === "done")).toBe(true);
    expect(off.board.alarms).toEqual([]);
    expect(doneTick(off, "13")).toBeGreaterThan(doneTick(on, "13") + 15);
    expect(repeats(off).length).toBeGreaterThanOrEqual(2);
  }, T);

  it("gives the same board every time", async () => {
    const a = await runReplay();
    const b = await runReplay();
    const shape = (r: ReplayResult) => JSON.stringify({ tasks: r.board.tasks, alarms: r.board.alarms, log: r.board.log, done: r.doneAtTick });
    expect(shape(a)).toBe(shape(b));
  }, T);
});
