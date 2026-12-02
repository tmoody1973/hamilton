import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Hamilton } from "hamilton";
import { simsupRoutes } from "simsup";
import { startService, type RunningService } from "./service.js";

let h: Hamilton;
let svc: RunningService;
let clock = 0;

beforeEach(async () => {
  clock = 0;
  h = new Hamilton({ path: join(mkdtempSync(join(tmpdir(), "routes-")), "b.db"), capacity: 1 });
  svc = await startService({ hamilton: h, port: 0, now: () => clock, sweepEveryMs: 0, extraRoutes: simsupRoutes(h, () => clock) });
});
afterEach(async () => {
  await svc.close();
  h.close();
});

const fire = async (body: unknown) => {
  const r = await fetch(`${svc.url}/simsup/fire`, { method: "POST", body: JSON.stringify(body) });
  return { status: r.status, json: await r.json() };
};

describe("simsup live routes", () => {
  it("floods the board", async () => {
    const r = await fire({ type: "flood", count: 30 });
    expect(r.json.message).toContain("30");
    expect(h.listTasks()).toHaveLength(30);
  });

  it("injects an urgent task and 1202 fires when every slot is busy", async () => {
    h.addTask({ id: "1", title: "routine", priority: "can_wait" }, 0);
    h.nextTask("A", 0);
    const r = await fire({ type: "urgent", id: "13", title: "Fix: login accepts an empty password" });
    expect(r.json.ok).toBe(true);
    expect(h.getBoard(0).alarms[0]?.code).toBe(1202);
  });

  it("refuses garbled data and says so", async () => {
    const r = await fire({ type: "bad_data" });
    expect(r.json.ok).toBe(true);
    expect(r.json.message).toContain("refused");
    expect(h.listTasks()).toHaveLength(0);
  });

  it("damages a save point and raises 1107 on the next hand-out", async () => {
    expect((await fire({ type: "bad_save" })).status).toBe(409);
    h.addTask({ id: "1", title: "x", priority: "normal" }, 0);
    h.nextTask("A", 0);
    h.saveProgress("A", "1", { stepId: "s0", stepName: "s0" }, 1);
    expect((await fire({ type: "bad_save" })).json.ok).toBe(true);
    h.whereWasI("A", 2);
    expect(h.getBoard(2).alarms.map((a) => a.code)).toEqual([1107]);
  });

  it("raises 1105 for a rate limit", async () => {
    await fire({ type: "rate_limit", agent: "Agent A" });
    expect(h.getBoard(0).alarms[0]?.code).toBe(1105);
  });

  it("kills HAMILTON and the board comes back", async () => {
    h.addTask({ id: "1", title: "survives", priority: "normal" }, 0);
    const r = await fire({ type: "kill_hamilton" });
    expect(r.json.ok).toBe(true);
    expect(h.getTask("1")?.title).toBe("survives");
  });

  it("queues crashes for scripted agents to pick up once", async () => {
    await fire({ type: "crash", agent: "Agent C" });
    expect(await (await fetch(`${svc.url}/simsup/pending-crashes`)).json()).toEqual(["Agent C"]);
    expect(await (await fetch(`${svc.url}/simsup/pending-crashes`)).json()).toEqual([]);
  });

  it("rejects unknown attacks and lists the known ones", async () => {
    expect((await fire({ type: "meteor" })).status).toBe(400);
    expect(await (await fetch(`${svc.url}/simsup/attacks`)).json()).toContain("all_at_once");
  });
});
