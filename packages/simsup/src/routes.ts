// Live attacks for the dashboard's SimSup buttons. Plug into hamilton-mcp's extraRoutes.
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Hamilton } from "hamilton";
import { GARBLED } from "./runner.js";
import { ATTACK_TYPES } from "./types.js";

export interface SimSupState {
  pendingCrashes: string[];
  counter: number;
}

export function createSimSupState(): SimSupState {
  return { pendingCrashes: [], counter: 0 };
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*" });
  res.end(JSON.stringify(body));
}

export function simsupRoutes(h: Hamilton, now: () => number, state: SimSupState = createSimSupState()) {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    url: URL,
    body: () => Promise<unknown>,
  ): Promise<boolean> => {
    if (req.method === "GET" && url.pathname === "/simsup/attacks") {
      send(res, 200, ATTACK_TYPES);
      return true;
    }
    // Scripted agents poll this to learn which of them should "crash" (go silent).
    if (req.method === "GET" && url.pathname === "/simsup/pending-crashes") {
      const list = state.pendingCrashes.splice(0);
      send(res, 200, list);
      return true;
    }
    if (req.method !== "POST" || url.pathname !== "/simsup/fire") return false;

    const b = ((await body()) ?? {}) as Record<string, unknown>;
    const type = b.type;
    const t = now();
    const priority = (b.priority as "critical" | "normal" | "can_wait" | undefined) ?? "can_wait";
    switch (type) {
      case "flood": {
        const count = Math.min(Math.max(Number(b.count ?? 30), 1), 500);
        for (let i = 0; i < count; i++) {
          h.addTask({ id: `flood-${++state.counter}`, title: `Routine task ${state.counter}`, priority }, t);
        }
        send(res, 200, { ok: true, message: `Added ${count} ${priority.replace("_", " ")} tasks.` });
        return true;
      }
      case "urgent": {
        const id = typeof b.id === "string" && b.id ? b.id : `urgent-${++state.counter}`;
        const title = typeof b.title === "string" && b.title ? b.title : "Urgent fix";
        send(res, 200, { ...h.addTask({ id, title, priority: "critical" }, t), message: `Injected critical task ${id}.` });
        return true;
      }
      case "bad_data": {
        const r = h.addTask({ ...GARBLED }, t);
        send(res, 200, { ok: !r.ok, message: r.ok ? "The board accepted garbled data." : `The board refused it: ${r.reason}` });
        return true;
      }
      case "bad_save": {
        const target =
          typeof b.taskId === "string" ? b.taskId : h.listTasks().find((x) => x.status !== "done" && x.completedSteps.length > 0)?.id;
        const ok = target ? h.corruptLatestSavePoint(target) : false;
        send(res, ok ? 200 : 409, { ok, message: ok ? `Damaged the newest save point of task ${target}.` : "No task has a save point yet." });
        return true;
      }
      case "rate_limit": {
        const agent = typeof b.agent === "string" && b.agent ? b.agent : "Agent A";
        const r = h.reportOverload(agent, "too many requests", "rate_limit", t);
        send(res, 200, { ok: true, message: r.message });
        return true;
      }
      case "crash": {
        const agent = typeof b.agent === "string" && b.agent ? b.agent : "Agent C";
        state.pendingCrashes.push(agent);
        send(res, 200, { ok: true, message: `${agent} will go silent. Scripted agents pick this up on their next poll.` });
        return true;
      }
      case "kill_hamilton": {
        try {
          h.restart();
          send(res, 200, { ok: true, message: "HAMILTON restarted. The board came back from SQLite." });
        } catch (e) {
          send(res, 409, { ok: false, message: (e as Error).message });
        }
        return true;
      }
      default:
        send(res, 400, { ok: false, message: `Unknown attack. Use one of: ${ATTACK_TYPES.join(", ")}.` });
        return true;
    }
  };
}
