// Turns HAMILTON's board into what the Crew page shows. Pure, so it is tested without Crew.
import type { Board, Priority, Status } from "hamilton";

export const STATUS_TEXT: Record<Status, string> = {
  waiting: "Waiting its turn",
  running: "Running",
  paused: "Paused, progress saved",
  held: "Held for the agent that crashed",
  done: "Done",
};
export const PRIORITY_TEXT: Record<Priority, string> = { critical: "Critical", normal: "Normal", can_wait: "Can wait" };
const ORDER: Status[] = ["running", "paused", "held", "waiting", "done"];

export interface PageView {
  mode: Board["mode"];
  busy: number;
  capacity: number;
  waiting: number;
  pausedOrHeld: number;
  done: number;
  latestAlarm: Board["alarms"][number] | null;
  /** Warning lights, each driven only by the live board. */
  lights: { id: string; label: string; on: boolean; meaning: string }[];
  tasks: { id: string; title: string; priority: string; status: string; agent: string; savedSteps: number }[];
  log: string[];
}

export function pageView(b: Board, maxTasks = 25, maxLog = 8): PageView {
  const count = (s: Status) => b.tasks.filter((t) => t.status === s).length;
  const tasks = [...b.tasks]
    .sort((x, y) => ORDER.indexOf(x.status) - ORDER.indexOf(y.status) || y.effectivePriority - x.effectivePriority || x.seq - y.seq)
    .slice(0, maxTasks)
    .map((t) => ({
      id: t.id,
      title: t.title,
      priority: PRIORITY_TEXT[t.priority],
      status: STATUS_TEXT[t.status],
      agent: t.owner ?? t.reservedFor ?? t.lastOwner ?? "",
      savedSteps: t.completedSteps.length,
    }));
  const busy = count("running");
  const lights = [
    { id: "comp-acty", label: "COMP ACTY", on: busy > 0, meaning: "At least one agent is working." },
    { id: "1202", label: "1202 FULL", on: busy >= b.capacity && count("waiting") + count("paused") > 0, meaning: "Every agent is busy and work is waiting or paused, progress saved." },
    { id: "1105", label: "1105 RATE", on: b.agents.some((a) => a.rateLimitedUntil !== null && a.rateLimitedUntil > b.now), meaning: "An agent hit \"too many requests\" and is being held back." },
    { id: "held", label: "HELD", on: count("held") > 0, meaning: "An agent went silent; its task is kept for it." },
  ];
  return {
    lights,
    mode: b.mode,
    busy: count("running"),
    capacity: b.capacity,
    waiting: count("waiting"),
    pausedOrHeld: count("paused") + count("held"),
    done: count("done"),
    latestAlarm: b.alarms.at(-1) ?? null,
    tasks,
    log: b.log.slice(-maxLog).reverse().map((l) => l.sentence),
  };
}
