import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { Hamilton } from "hamilton";
import { startService, type RunningService } from "./service.js";

let h: Hamilton;
let svc: RunningService;
let clock = 0;

beforeEach(async () => {
  clock = 0;
  h = new Hamilton({ path: ":memory:", capacity: 2 });
  svc = await startService({ hamilton: h, port: 0, now: () => clock, sweepEveryMs: 0 });
});
afterEach(async () => {
  await svc.close();
  h.close();
});

async function connect(): Promise<Client> {
  const c = new Client({ name: "test-agent", version: "0" });
  await c.connect(new StreamableHTTPClientTransport(new URL(`${svc.url}/mcp`)));
  return c;
}

const textOf = (r: unknown): string => ((r as { content: { text: string }[] }).content[0]!.text);

async function post(path: string, body: unknown) {
  const r = await fetch(`${svc.url}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json() };
}

describe("hamilton-mcp", () => {
  it("offers five tools with plain-English descriptions", async () => {
    const c = await connect();
    const { tools } = await c.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(["next_task", "report_overload", "save_progress", "start_step", "where_was_i"]);
    const where = tools.find((t) => t.name === "where_was_i")!;
    expect(where.description).toContain("Call this first if you are starting a session and may have been working on something before.");
    for (const t of tools) expect((t.description ?? "").length).toBeGreaterThan(40);
    await c.close();
  });

  it("start_step: a crash between a refund and its save is reported to the next session, with the same key", async () => {
    await post("/tasks", { id: "r1", title: "Refund order 42", priority: "normal" });
    const a = await connect();
    await a.callTool({ name: "next_task", arguments: { agent: "Agent R" } });
    const first = textOf(await a.callTool({ name: "start_step", arguments: { agent: "Agent R", task_id: "r1", step_id: "refund", step_name: "Refund issued" } }));
    const key = /idempotency key (hamilton-[0-9a-f]+)/.exec(first)?.[1];
    expect(first).toMatch(/^Go\. Use idempotency key hamilton-/);
    await a.close();
    // Agent R crashes after the refund call, before save_progress. A new session asks where it was.
    const b = await connect();
    const where = textOf(await b.callTool({ name: "where_was_i", arguments: { agent: "Agent R" } }));
    expect(where).toContain('step "Refund issued" (refund) was started but never saved');
    expect(where).toContain(key!);
    const again = textOf(await b.callTool({ name: "start_step", arguments: { agent: "Agent R", task_id: "r1", step_id: "refund", step_name: "Refund issued" } }));
    expect(again).toContain("attempt 2");
    expect(again).toContain(key!);
    await b.callTool({ name: "save_progress", arguments: { agent: "Agent R", task_id: "r1", step_id: "refund", step_name: "Refund issued" } });
    const done = textOf(await b.callTool({ name: "start_step", arguments: { agent: "Agent R", task_id: "r1", step_id: "refund", step_name: "Refund issued" } }));
    expect(done).toBe("Step refund is already done and saved. Skip it.");
    await b.close();
  });
  it("walks the loop: next task, save, crash, where was I", async () => {
    await post("/tasks", { id: "7", title: "Add login tests", priority: "normal" });
    const a = await connect();
    const next = await a.callTool({ name: "next_task", arguments: { agent: "Agent A" } });
    expect(textOf(next)).toContain('Task 7, "Add login tests"');
    const saved = await a.callTool({
      name: "save_progress",
      arguments: { agent: "Agent A", task_id: "7", step_id: "tests-written", step_name: "Tests written", git_commit: "abc123" },
    });
    expect(textOf(saved)).toBe("saved");
    await a.close();

    // A brand-new session of the same agent, after the silence rule fires.
    clock = 3 * 60_000;
    h.sweep(clock);
    const b = await connect();
    const where = await b.callTool({ name: "where_was_i", arguments: { agent: "Agent A" } });
    expect(textOf(where)).toContain("skip: tests-written");
    expect(textOf(where)).toContain("abc123");
    await b.close();
  });

  it("refuses to save a task the agent does not hold", async () => {
    await post("/tasks", { id: "7", title: "x", priority: "normal" });
    const c = await connect();
    const r = await c.callTool({ name: "save_progress", arguments: { agent: "Z", task_id: "7", step_id: "s", step_name: "s" } });
    expect(r.isError).toBe(true);
    await c.close();
  });

  it("raises 1105 through report_overload", async () => {
    const c = await connect();
    const r = await c.callTool({ name: "report_overload", arguments: { agent: "Agent B", note: "429", reason: "rate_limit" } });
    expect(textOf(r)).toContain("Alarm 1105 (noted)");
    expect((await (await fetch(`${svc.url}/board`)).json()).alarms[0].code).toBe(1105);
    await c.close();
  });

  it("shares one board between every agent", async () => {
    await post("/tasks", [
      { id: "1", title: "one", priority: "normal" },
      { id: "2", title: "two", priority: "normal" },
    ]);
    const a = await connect();
    const b = await connect();
    const ra = textOf(await a.callTool({ name: "next_task", arguments: { agent: "A" } }));
    const rb = textOf(await b.callTool({ name: "next_task", arguments: { agent: "B" } }));
    expect(ra).toContain("Task 1");
    expect(rb).toContain("Task 2");
    await a.close();
    await b.close();
  });

  it("runs the interrupt line end to end: 1202, /urgent, switch", async () => {
    await post("/tasks", [
      { id: "11", title: "Add tests", priority: "normal" },
      { id: "12", title: "Update the README", priority: "can_wait" },
    ]);
    const a = await connect();
    const c = await connect();
    await a.callTool({ name: "next_task", arguments: { agent: "A" } });
    await c.callTool({ name: "next_task", arguments: { agent: "C" } });
    await post("/tasks", { id: "13", title: "Fix: login accepts an empty password", priority: "critical" });

    expect(await (await fetch(`${svc.url}/urgent?agent=A`)).text()).toBe("");
    expect(await (await fetch(`${svc.url}/urgent?agent=C`)).text()).toBe("Save your work and switch to Task 13");
    const sw = textOf(await c.callTool({ name: "next_task", arguments: { agent: "C" } }));
    expect(sw).toContain("Task 13");
    expect(sw).toContain("paused with its progress saved");
    expect(await (await fetch(`${svc.url}/urgent?agent=C`)).text()).toBe("");
    await a.close();
    await c.close();
  });

  it("records a save point from a git post-commit hook", async () => {
    await post("/tasks", { id: "5", title: "x", priority: "normal" });
    h.nextTask("Agent A", 0);
    const r = await post("/save-point", { agent: "Agent A", task: "5", commit: "deadbeef", step: "tests written" });
    expect(r.status).toBe(200);
    const t = h.getTask("5")!;
    expect(t.savePoint).toMatchObject({ stepId: "tests-written", stepName: "tests written", commit: "deadbeef" });
    expect((await post("/save-point", { agent: "Agent A" })).status).toBe(400);
    expect((await post("/save-point", { agent: "Nobody", task: "5", step: "s" })).status).toBe(409);
  });

  it("rejects bad requests clearly", async () => {
    expect((await fetch(`${svc.url}/urgent`)).status).toBe(400);
    expect((await post("/mode", { mode: "maybe" })).status).toBe(400);
    expect((await post("/capacity", { capacity: 0 })).status).toBe(400);
    expect((await fetch(`${svc.url}/nope`)).status).toBe(404);
    const bad = await fetch(`${svc.url}/tasks`, { method: "POST", body: "{not json" });
    expect(bad.status).toBe(400);
  });

  it("streams board changes over /events", async () => {
    const ctrl = new AbortController();
    const res = await fetch(`${svc.url}/events`, { signal: ctrl.signal });
    const reader = res.body!.getReader();
    const dec = new TextDecoder();
    let buf = "";
    const read = async () => {
      const { value } = await reader.read();
      buf += dec.decode(value);
    };
    await read(); // initial board
    await post("/tasks", { id: "1", title: "streamed", priority: "normal" });
    while (!buf.includes('"type":"log"')) await read();
    expect(buf).toContain("streamed");
    ctrl.abort();
  });

  it("switches HAMILTON off and on", async () => {
    expect((await post("/mode", { mode: "off" })).json).toEqual({ ok: true, mode: "off" });
    expect(h.mode).toBe("off");
  });

  it("serves the alarm reference", async () => {
    const ref = await (await fetch(`${svc.url}/alarm-reference`)).json();
    expect(ref).toHaveLength(8);
  });
  it("answers the open reads under /api/ too (Kiro Crew's app proxy), and nothing else", async () => {
    expect((await fetch(`${svc.url}/api/health`)).status).toBe(200);
    const board = await (await fetch(`${svc.url}/api/board`)).json();
    expect(board).toHaveProperty("tasks");
    expect(await (await fetch(`${svc.url}/api/alarm-reference`)).json()).toHaveLength(8);
    // Writes and the MCP endpoint are not reachable under /api/.
    const r = await fetch(`${svc.url}/api/mode`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: "off" }) });
    expect(r.status).toBe(404);
    expect(h.mode).toBe("on");
    expect((await fetch(`${svc.url}/api/urgent?agent=A`)).status).toBe(404);
  });
  it("clears the board on POST /reset", async () => {
    await post("/tasks", { id: "r1", title: "To be cleared", priority: "normal" });
    expect((await post("/reset", {})).json).toEqual({ ok: true });
    const board = await (await fetch(`${svc.url}/board`)).json();
    expect(board.tasks).toHaveLength(0);
    expect(board.mode).toBe("on");
  });
});
