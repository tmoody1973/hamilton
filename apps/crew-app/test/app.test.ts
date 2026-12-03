import { spawn, execSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Hamilton } from "hamilton";
import { pageView } from "../ui/src/model.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "app.json"), "utf8"));

describe("app.json follows the Kiro Crew manifest rules (kiro.dev/docs/crew/apps/manifest)", () => {
  it("has the required fields in the required shapes", () => {
    expect(manifest.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/);
    for (const k of ["name", "version", "displayName", "description"]) expect(typeof manifest[k] === "string" && manifest[k].length > 0).toBe(true);
  });
  it("points only at files inside the app that exist", () => {
    const paths = [...manifest.agents, ...manifest.skills, manifest.iconPath, manifest.backend.entryPoint];
    for (const p of paths) {
      expect(p.startsWith("/") || p.includes("..")).toBe(false);
      expect(existsSync(join(root, p))).toBe(true);
    }
    for (const s of manifest.skills) expect(existsSync(join(root, s, "SKILL.md"))).toBe(true);
    expect(manifest.highlights.length).toBeLessThanOrEqual(10);
  });
  it("runs the backend on a fixed port Crew allows (9100-9200), and agents reach HAMILTON there", () => {
    const port = Number(manifest.backend.port);
    expect(port).toBeGreaterThanOrEqual(9100);
    expect(port).toBeLessThanOrEqual(9200);
    expect(new URL(manifest.mcpServers.hamilton.url).port).toBe(String(port));
    for (const a of manifest.agents) {
      const agent = JSON.parse(readFileSync(join(root, a), "utf8"));
      expect(agent.tools).toContain("@hamilton:hamilton");
      expect(agent.prompt).toContain("hamilton-checkin");
    }
  });
  it("has a check-in skill that names all five tools", () => {
    const skill = readFileSync(join(root, "skills/hamilton-checkin/SKILL.md"), "utf8");
    expect(skill).toMatch(/^---\nname: hamilton-checkin\ndescription: .+\n/);
    for (const tool of ["next_task", "save_progress", "where_was_i", "report_overload", "start_step"]) expect(skill).toContain(tool);
  });
  it("declares its Cmd+K command the documented way (id, title, prompt)", () => {
    for (const c of manifest.contributes.commands) for (const k of ["id", "title", "prompt"]) expect(typeof c[k]).toBe("string");
  });
  it("keeps the promise wording exactly", () => {
    const page = readFileSync(join(root, "ui/src/App.tsx"), "utf8");
    expect(page).toContain("Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost.");
  });
});

describe("the Crew page's view of the board", () => {
  it("counts tasks, shows the latest alarm, and lists running work first", () => {
    const h = new Hamilton({ path: ":memory:", capacity: 1 });
    h.addTask({ id: "1", title: "Routine", priority: "can_wait" }, 0);
    h.nextTask("Agent A", 0);
    h.addTask({ id: "2", title: "Urgent fix", priority: "critical" }, 1000);
    const v = pageView(h.getBoard(1000));
    expect(v.busy).toBe(1);
    expect(v.capacity).toBe(1);
    expect(v.waiting).toBe(1);
    expect(v.latestAlarm?.display).toBe("1202");
    expect(v.tasks[0]!.status).toBe("Running");
    expect(v.tasks.find((t) => t.id === "2")!.agent).toBe("Agent A");
    const on = Object.fromEntries(v.lights.map((l) => [l.id, l.on]));
    expect(on).toEqual({ "comp-acty": true, "1202": true, "1105": false, held: false });
    h.close();
  });
});

describe("warning lights", () => {
  it("are all off on an empty board", () => {
    const h = new Hamilton({ path: ":memory:", capacity: 2 });
    expect(pageView(h.getBoard(0)).lights.every((l) => !l.on)).toBe(true);
    h.close();
  });
  it("show 1105 while an agent is held back for a rate limit, and not after", () => {
    const h = new Hamilton({ path: ":memory:", capacity: 2 });
    h.nextTask("Agent A", 0);
    h.reportOverload("Agent A", "429", "rate_limit", 0);
    expect(pageView(h.getBoard(1000)).lights.find((l) => l.id === "1105")!.on).toBe(true);
    expect(pageView(h.getBoard(60_000)).lights.find((l) => l.id === "1105")!.on).toBe(false);
    h.close();
  });
});

describe("the backend, started the way Crew starts it", () => {
  const port = 9100 + Math.floor(Math.random() * 100);
  const home = mkdtempSync(join(tmpdir(), "crew-home-"));
  let child: ChildProcess;
  const start = async () => {
    child = spawn(process.execPath, [join(root, "backend/server.mjs")], { env: { ...process.env, PORT: String(port), KIROCREW_HOME: home, KIROCREW_APP_NAME: "hamilton" }, stdio: "ignore" });
    for (let i = 0; i < 100; i++) {
      try { if ((await fetch(`http://127.0.0.1:${port}/health`)).ok) return; } catch { /* starting */ }
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error("backend did not start");
  };
  const stop = () => new Promise<void>((r) => { child.once("exit", () => r()); child.kill("SIGINT"); });
  beforeAll(async () => {
    if (!existsSync(join(root, "backend/hamilton-server.mjs"))) execSync("pnpm -w build:server && cp ../../dist/server/hamilton-server.mjs backend/", { cwd: root, stdio: "ignore" });
    await start();
  }, 120_000);
  afterAll(async () => { if (child && child.exitCode === null) await stop(); });

  it("answers the page's read through Crew's proxy path, and speaks MCP", async () => {
    expect((await (await fetch(`http://127.0.0.1:${port}/api/board`)).json())).toHaveProperty("tasks");
    const r = await fetch(`http://127.0.0.1:${port}/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const text = await r.text();
    for (const tool of ["next_task", "save_progress", "where_was_i", "report_overload"]) expect(text).toContain(tool);
  });
  it("keeps the board in the app's data folder, and it survives a restart", async () => {
    const add = await fetch(`http://127.0.0.1:${port}/tasks`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "keep", title: "Survives a restart", priority: "normal" }) });
    expect(add.ok).toBe(true);
    const db = join(home, "apps", "hamilton", "data", "hamilton.db");
    expect(statSync(db).size).toBeGreaterThan(0);
    await stop();
    await start();
    const board = await (await fetch(`http://127.0.0.1:${port}/board`)).json();
    expect(board.tasks.map((t: { id: string }) => t.id)).toContain("keep");
  }, 30_000);
});
