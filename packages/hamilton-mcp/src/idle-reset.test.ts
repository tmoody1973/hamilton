import { describe, expect, it } from "vitest";
import { Hamilton } from "hamilton";
import { IdleReset } from "./idle-reset.js";

const MIN = 60_000;

function setup(idleMin = 10) {
  let clock = 0;
  const h = new Hamilton({ path: ":memory:", capacity: 2 });
  const r = new IdleReset(h, { idleMs: idleMin * MIN, now: () => clock, checkEveryMs: 0 });
  return { h, r, at: (min: number) => (clock = min * MIN) };
}

describe("idle reset", () => {
  it("clears a board that has been idle long enough", () => {
    const { h, r, at } = setup();
    h.addTask({ id: "1", title: "x", priority: "normal" }, 0);
    h.nextTask("A", 0);
    expect(r.check()).toBe(false); // not idle yet
    at(9);
    expect(r.check()).toBe(false);
    at(10);
    expect(r.check()).toBe(true);
    expect(h.listTasks()).toEqual([]);
    expect(h.getBoard(10 * MIN).agents).toEqual([]);
  });

  it("does not clear while there is activity, however long the visit", () => {
    const { h, r, at } = setup();
    h.addTask({ id: "1", title: "x", priority: "normal" }, 0);
    for (let m = 5; m <= 60; m += 5) {
      at(m);
      h.nextTask("A", m * MIN); // an agent checking in is activity
      expect(r.check()).toBe(false);
    }
    expect(h.listTasks()).toHaveLength(1);
  });

  it("clears once, then leaves an empty board alone", () => {
    const { h, r, at } = setup();
    h.addTask({ id: "1", title: "x", priority: "normal" }, 0);
    at(20);
    expect(r.check()).toBe(true);
    at(60);
    expect(r.check()).toBe(false);
    at(120);
    expect(r.check()).toBe(false);
    // The log keeps the one line saying the board was cleared.
    expect(h.getBoard(120 * MIN).log).toHaveLength(1);
  });

  it("lets a new visitor start straight away after a clear", () => {
    const { h, r, at } = setup();
    h.addTask({ id: "1", title: "x", priority: "normal" }, 0);
    at(30);
    r.check();
    expect(h.addTask({ id: "1", title: "again", priority: "critical" }, 31 * MIN).ok).toBe(true);
  });

  it("stops cleanly", () => {
    const { h, r } = setup();
    r.stop();
    expect(() => h.addTask({ id: "1", title: "x", priority: "normal" }, 0)).not.toThrow();
  });
});
