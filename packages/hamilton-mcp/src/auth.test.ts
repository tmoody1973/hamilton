import { afterEach, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { Hamilton } from "hamilton";
import { simsupRoutes } from "simsup";
import { startService, type RunningService } from "./service.js";

const TOKEN = "a-long-enough-test-token-1234";
let svc: RunningService | null = null;
let h: Hamilton | null = null;

async function boot(opts: { writeToken?: string; maxStreams?: number } = { writeToken: TOKEN }) {
  h = new Hamilton({ path: ":memory:", capacity: 2 });
  svc = await startService({ hamilton: h, port: 0, now: () => 0, sweepEveryMs: 0, extraRoutes: simsupRoutes(h, () => 0), ...opts });
  return svc;
}
afterEach(async () => {
  await svc?.close();
  h?.close();
  svc = h = null;
});

const call = (path: string, init: RequestInit = {}, token?: string) =>
  fetch(`${svc!.url}${path}`, { ...init, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(init.headers ?? {}) } });
const post = (path: string, body: unknown, token?: string) =>
  call(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }, token);

describe("write token", () => {
  it("leaves reading the board open", async () => {
    await boot();
    for (const path of ["/health", "/board", "/alarm-reference"]) expect((await call(path)).status, path).toBe(200);
    const events = new AbortController();
    const r = await fetch(`${svc!.url}/events`, { signal: events.signal });
    expect(r.status).toBe(200);
    events.abort();
  });

  it("refuses every write without the token, with a plain message", async () => {
    await boot();
    const task = { id: "1", title: "x", priority: "normal" };
    const writes: [string, () => Promise<Response>][] = [
      ["POST /tasks", () => post("/tasks", task)],
      ["POST /mode", () => post("/mode", { mode: "off" })],
      ["POST /capacity", () => post("/capacity", { capacity: 5 })],
      ["POST /reset", () => post("/reset", {})],
      ["POST /save-point", () => post("/save-point", { agent: "A", task: "1", step: "s" })],
      ["GET /urgent", () => call("/urgent?agent=A")],
      ["POST /simsup/fire", () => post("/simsup/fire", { type: "flood" })],
      ["GET /simsup/attacks", () => call("/simsup/attacks")],
      ["POST /mcp", () => post("/mcp", { jsonrpc: "2.0", id: 1, method: "tools/list" })],
    ];
    for (const [name, fn] of writes) {
      const r = await fn();
      expect(r.status, name).toBe(401);
      expect(r.headers.get("www-authenticate"), name).toBe("Bearer");
      expect((await r.json()).reason, name).toContain("write token");
    }
    // Nothing changed.
    expect(h!.listTasks()).toEqual([]);
    expect(h!.mode).toBe("on");
    expect(h!.capacity).toBe(2);
  });

  it("refuses a wrong token, a token of the wrong shape, and a token in the URL", async () => {
    await boot();
    expect((await post("/tasks", {}, "not-the-token-not-the-token")).status).toBe(401);
    expect((await call("/tasks", { method: "POST", headers: { authorization: TOKEN } })).status).toBe(401);
    expect((await call(`/tasks?token=${TOKEN}`, { method: "POST" })).status).toBe(401);
  });

  it("accepts the right token for every kind of write", async () => {
    await boot();
    expect((await post("/tasks", { id: "1", title: "x", priority: "normal" }, TOKEN)).status).toBe(200);
    expect((await post("/mode", { mode: "off" }, TOKEN)).status).toBe(200);
    expect((await call("/urgent?agent=A", {}, TOKEN)).status).toBe(200);
    expect((await post("/simsup/fire", { type: "flood", count: 2 }, TOKEN)).status).toBe(200);
    expect(h!.listTasks().length).toBe(3);
  });

  it("protects the MCP endpoint, and lets an MCP client connect with the token", async () => {
    await boot();
    const url = new URL(`${svc!.url}/mcp`);
    const bad = new Client({ name: "x", version: "0" });
    await expect(bad.connect(new StreamableHTTPClientTransport(url))).rejects.toThrow();
    const good = new Client({ name: "x", version: "0" });
    await good.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers: { authorization: `Bearer ${TOKEN}` } } }));
    expect((await good.listTools()).tools).toHaveLength(4);
    await good.close();
  });

  it("allows the browser to send the Authorization header", async () => {
    await boot();
    const r = await call("/tasks", { method: "OPTIONS" });
    expect(r.status).toBe(204);
    expect(r.headers.get("access-control-allow-headers")).toContain("authorization");
  });

  it("behaves as before when no token is set (local use)", async () => {
    await boot({});
    expect((await post("/tasks", { id: "1", title: "x", priority: "normal" })).status).toBe(200);
  });
});

describe("safe to expose", () => {
  it("refuses a public address without a token", async () => {
    const e = new Hamilton({ path: ":memory:" });
    await expect(startService({ hamilton: e, port: 0, host: "0.0.0.0" })).rejects.toThrow(/without a write token/);
    e.close();
  });

  it("refuses a token that is too short", async () => {
    const e = new Hamilton({ path: ":memory:" });
    await expect(startService({ hamilton: e, port: 0, writeToken: "short" })).rejects.toThrow(/at least 16/);
    e.close();
  });

  it("listens on a public address when there is a token", async () => {
    h = new Hamilton({ path: ":memory:" });
    svc = await startService({ hamilton: h, port: 0, host: "0.0.0.0", writeToken: TOKEN, sweepEveryMs: 0 });
    expect((await fetch(`http://127.0.0.1:${svc.port}/health`)).status).toBe(200);
  });

  it("limits how many dashboards can watch at once", async () => {
    await boot({ writeToken: TOKEN, maxStreams: 2 });
    const aborts = [0, 1].map(() => new AbortController());
    for (const a of aborts) expect((await fetch(`${svc!.url}/events`, { signal: a.signal })).status).toBe(200);
    expect((await fetch(`${svc!.url}/events`)).status).toBe(503);
    aborts.forEach((a) => a.abort());
  });
});
