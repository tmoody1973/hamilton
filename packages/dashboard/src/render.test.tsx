import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AgentCards, AlarmBanner, AlarmReferencePage, Compare, GetStarted, Guide, JobBoard } from "./components.js";
import type { View, ViewTask } from "./model.js";

const t = (id: string, o: Partial<ViewTask> = {}): ViewTask => ({
  id, title: `Task ${id} title`, priority: "normal", status: "waiting", owner: null, lastOwner: null, reservedFor: null, saved: null, ...o,
});
const base: View = { mode: "on", capacity: 3, now: 0, tasks: [], agents: [], alarms: [], log: [] };

describe("screens", () => {
  it("shows the alarm sentence, level and what to do", () => {
    const v: View = { ...base, alarms: [{ id: 1, time: 0, code: 1202, display: "1202", level: "recovered", sentence: "All agents busy.", whatToDo: "Nothing.", taskId: null, agent: null }] };
    const html = renderToString(<AlarmBanner view={v} />);
    expect(html).toContain("ALARM 1202");
    expect(html).toContain("recovered");
    expect(html).toContain("All agents busy.");
  });

  it("shows a quiet banner when there are no alarms", () => {
    expect(renderToString(<AlarmBanner view={base} />)).toContain("empty");
  });

  it("renders a ghost card for a crashed agent", () => {
    const v: View = { ...base, tasks: [t("13", { status: "held", lastOwner: "Agent C", saved: "tests written" })] };
    const html = renderToString(<AgentCards view={v} />);
    expect(html).toContain("agent-ghost");
    expect(html).toContain("Waiting to resume");
  });

  it("renders the job board with a folded tail", () => {
    const tasks = [t("13", { priority: "critical", status: "running", owner: "Agent C" }), ...Array.from({ length: 30 }, (_, i) => t(`f${i}`, { priority: "can_wait", status: "paused" }))];
    const html = renderToString(<JobBoard view={{ ...base, tasks }} />);
    expect(html).toContain("Task 13");
    expect(html).toMatch(/\+ (\d|<!-- -->)+.*more routine tasks/s);
  });

  it("says everything is finished, not that the board is empty", () => {
    const html = renderToString(<JobBoard view={{ ...base, tasks: [t("1", { status: "done" }), t("2", { status: "done" })] }} />);
    expect(html).toContain("Everything is finished");
    expect(html).not.toContain("Nothing on the board yet");
  });

  it("explains the board in plain English, with every status", () => {
    const html = renderToString(<Guide />);
    expect(html).toContain("How to read this board");
    for (const s of ["Running", "Waiting", "Paused", "Held", "Done"]) expect(html).toContain(s);
    expect(html).toContain("progress is saved");
    expect(html).toMatch(/<details[^>]*open/);
  });

  it("tells a visitor to an empty live board how to put work on it", () => {
    const html = renderToString(<GetStarted onWatchDemo={() => {}} />);
    expect(html).toContain("pnpm hamilton serve");
    expect(html).toContain("http://localhost:4141/mcp");
    expect(html).toContain("hamilton add");
    expect(html).toContain("Watch the recorded demo");
  });

  it("says how a task gets onto an empty board", () => {
    expect(renderToString(<JobBoard view={base} />)).toContain("hamilton add");
  });

  it("lists all eight alarm codes and marks planned ones", () => {
    const html = renderToString(<AlarmReferencePage />);
    for (const code of ["1202", "1107", "1105", "1203", "1204", "1201", "1210", "0214"]) expect(html).toContain(code);
    expect((html.match(/pill-planned/g) ?? []).length).toBe(5);
  });

  it("compares without and with HAMILTON", () => {
    const waiting: View = { ...base, tasks: [t("13", { priority: "critical" }), t("1"), t("2")] };
    const done: View = { ...base, tasks: [t("13", { priority: "critical", status: "done" })] };
    const html = renderToString(<Compare on={done} off={waiting} />);
    expect(html).toContain("Without HAMILTON");
    expect(html).toContain("still waiting, behind 2 other tasks");
    expect(html).toContain("Task 13 is done.");
  });
});

describe("the hosted board when it is quiet", () => {
  it("says it is the shared demo, that it clears itself, and that agents need the token", () => {
    const html = renderToString(<GetStarted remote onWatchDemo={() => {}} />);
    expect(html).toContain("Our hosted HAMILTON is quiet right now");
    expect(html).toContain("clears itself after an hour");
    expect(html).toContain("write token");
  });
  it("keeps the plain heading on your own board", () => {
    expect(renderToString(<GetStarted onWatchDemo={() => {}} />)).toContain("This board is empty");
  });
});
