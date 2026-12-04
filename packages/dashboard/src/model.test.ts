import { describe, expect, it } from "vitest";
import type { RunRecording } from "hamilton";
import { agentCards, boardRows, formatClock, headline, viewFromFrame, type View, type ViewTask } from "./model.js";

const task = (id: string, o: Partial<ViewTask> = {}): ViewTask => ({
  id,
  title: `Task ${id}`,
  priority: "normal",
  status: "waiting",
  owner: null,
  lastOwner: null,
  reservedFor: null,
  saved: null,
  ...o,
});

const view = (tasks: ViewTask[], extra: Partial<View> = {}): View => ({
  mode: "on",
  capacity: 3,
  now: 0,
  tasks,
  agents: [],
  alarms: [],
  log: [],
  ...extra,
});

describe("agentCards", () => {
  it("shows a crashed agent as a ghost while its task is held", () => {
    const v = view([task("13", { status: "held", lastOwner: "Agent C", saved: "tests written" })], {
      agents: [{ name: "Agent C", lastCheckIn: 0, rateLimitedUntil: null }],
    });
    const c = agentCards(v)[0]!;
    expect(c.state).toBe("ghost");
    expect(c.note).toContain("Nothing is lost");
  });

  it("brings the agent back to full color once it holds a task again", () => {
    const v = view([task("13", { status: "running", owner: "Agent C" })], {
      agents: [{ name: "Agent C", lastCheckIn: 0, rateLimitedUntil: null }],
    });
    expect(agentCards(v)[0]!.state).toBe("working");
  });

  it("marks rate-limited idle agents as held back, and plain idle otherwise", () => {
    const v = view([], {
      now: 5000,
      agents: [
        { name: "A", lastCheckIn: 0, rateLimitedUntil: 30_000 },
        { name: "B", lastCheckIn: 0, rateLimitedUntil: null },
      ],
    });
    expect(agentCards(v).map((c) => c.state)).toEqual(["held_back", "idle"]);
  });
});

describe("boardRows", () => {
  it("lists running first, then paused, folding the long tail into one row", () => {
    const tasks = [
      task("13", { priority: "critical", status: "running", owner: "C" }),
      task("3", { status: "running", owner: "B" }),
      task("12", { priority: "can_wait", status: "paused" }),
      ...Array.from({ length: 40 }, (_, i) => task(`f${i}`, { priority: "can_wait", status: "paused" })),
      task("1", { status: "done" }),
    ];
    const s = boardRows(tasks, 6);
    expect(s.rows.length).toBeLessThanOrEqual(6);
    expect(s.rows[0]).toMatchObject({ kind: "task", task: { id: "13" } });
    const last = s.rows[s.rows.length - 1]!;
    expect(last).toMatchObject({ kind: "group", status: "paused", priority: "can_wait" });
    // Nothing disappears: shown tasks plus the folded count equals every live task.
    const shown = s.rows.reduce((n, r) => n + (r.kind === "task" ? 1 : r.count), 0);
    expect(shown).toBe(tasks.length - 1);
    expect(s.done).toBe(1);
  });

  it("always shows running and held tasks even past the limit", () => {
    const tasks = Array.from({ length: 5 }, (_, i) => task(String(i), { status: "running", owner: `A${i}` }));
    expect(boardRows(tasks, 2).rows.filter((r) => r.kind === "task")).toHaveLength(5);
  });
});

describe("replay view", () => {
  const run: RunRecording = {
    mode: "on",
    capacity: 3,
    frames: [
      { tick: 0, now: 0, tasks: [], agents: [] },
      { tick: 1, now: 10_000, tasks: [], agents: [] },
    ],
    alarms: [{ id: 1, time: 10_000, code: 1202, display: "1202", level: "recovered", sentence: "All agents busy.", whatToDo: "Nothing.", taskId: null, agent: null }],
    log: [{ id: 1, time: 0, kind: "added", sentence: "added", taskId: null, agent: null }],
  };

  it("shows alarms only once their time has come", () => {
    expect(viewFromFrame(run, 0).alarms).toHaveLength(0);
    expect(viewFromFrame(run, 1).alarms).toHaveLength(1);
    expect(viewFromFrame(run, 99).alarms).toHaveLength(1);
    expect(viewFromFrame(run, -3).log).toHaveLength(1);
  });

  it("uses the latest alarm sentence as the headline", () => {
    expect(headline(viewFromFrame(run, 1))).toBe("All agents busy.");
    expect(headline(viewFromFrame(run, 0))).toContain("empty");
  });
});

describe("formatClock", () => {
  it("formats minutes and seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(125_000)).toBe("2:05");
  });
  it("shows a real service's clock time as the time of day", () => {
    const t = new Date(2026, 11, 4, 6, 55, 34).getTime();
    expect(formatClock(t)).toBe("06:55:34");
  });
});

import { extractToken, isRemote, shouldProbe, showSimSup } from "./api.js";

describe("hosted demo access", () => {
  it("reads the write token from the URL fragment only", () => {
    expect(extractToken("#token=abc123")).toBe("abc123");
    expect(extractToken("#/alarms&token=abc%2B123")).toBe("abc+123");
    expect(extractToken("#/alarms")).toBeNull();
    expect(extractToken("")).toBeNull();
    // A token in the query string is not accepted: it would be logged.
    expect(extractToken("?token=abc123")).toBeNull();
  });

  it("knows whether the live HAMILTON is on another machine", () => {
    expect(isRemote("http://127.0.0.1:4141")).toBe(false);
    expect(isRemote("http://localhost:4141")).toBe(false);
    expect(isRemote("https://hamilton.example.com")).toBe(true);
    expect(isRemote("not a url")).toBe(false);
  });

  it("hides SimSup's buttons from visitors to a hosted demo, but not locally or with a token", () => {
    expect(showSimSup(false, null)).toBe(true);
    expect(showSimSup(true, null)).toBe(false);
    expect(showSimSup(true, "abc")).toBe(true);
  });
});

describe("looking for a live HAMILTON", () => {
  it("never reaches into the visitor's computer from the public site", () => {
    expect(shouldProbe("https://hamilton-green-five.vercel.app/board/", "http://127.0.0.1:4141")).toBe(false);
    expect(shouldProbe("http://example.com/board/", "http://localhost:4141")).toBe(false);
  });
  it("looks for a local HAMILTON when the page is local", () => {
    expect(shouldProbe("http://127.0.0.1:8765/board/", "http://127.0.0.1:4141")).toBe(true);
    expect(shouldProbe("http://localhost:5173/", "http://localhost:4141")).toBe(true);
  });
  it("looks for a hosted HAMILTON over https", () => {
    expect(shouldProbe("https://hamilton-green-five.vercel.app/board/", "https://hamilton.moodyco.dev")).toBe(true);
  });
  it("does not look when the address is broken", () => {
    expect(shouldProbe("https://hamilton-green-five.vercel.app/board/", "not a url")).toBe(false);
  });
});
