import { afterEach, describe, expect, it } from "vitest";
import fc from "fast-check";
import { Hamilton, PRIORITIES } from "hamilton";
import { parseAddArgs, runClient, type ClientEnv } from "./client.js";
import { startService, type RunningService } from "./service.js";

const TOKEN = "a-long-enough-test-token-1234";
let svc: RunningService | null = null;
let h: Hamilton | null = null;

async function boot(writeToken?: string) {
  h = new Hamilton({ path: ":memory:", capacity: 2 });
  svc = await startService({ hamilton: h, port: 0, now: () => 0, sweepEveryMs: 0, ...(writeToken ? { writeToken } : {}) });
  return svc;
}
afterEach(async () => {
  await svc?.close();
  h?.close();
  svc = h = null;
});

const env = (over: Partial<ClientEnv> = {}): ClientEnv => ({ url: svc!.url, fetch, now: () => 1_000, ...over });

describe("hamilton add", () => {
  it("files a critical task that the next agent to check in gets first", async () => {
    await boot();
    h!.addTask({ id: "r1", title: "Routine refactor", priority: "normal" }, 0);
    const r = await runClient("add", ["Fix: tests fail on main", "--priority", "critical", "--id", "fix-1"], env());
    expect(r.code).toBe(0);
    expect(r.out).toContain('Added task fix-1 "Fix: tests fail on main" as critical');
    const next = h!.nextTask("agent-a", 1);
    expect(next.kind === "task" && next.task.id).toBe("fix-1");
  });

  it("makes up an id when none is given, and defaults to normal", async () => {
    await boot();
    const r = await runClient("add", ["Write a hello note"], env({ now: () => 36 }));
    expect(r.code).toBe(0);
    expect(h!.getTask("cli-10")).toMatchObject({ title: "Write a hello note", priority: "normal" });
  });

  it("sends the token, and says plainly when it is missing", async () => {
    await boot(TOKEN);
    const without = await runClient("add", ["x"], env());
    expect(without.code).toBe(1);
    expect(without.out).toContain("Set HAMILTON_TOKEN");
    expect(h!.listTasks()).toHaveLength(0);
    const withIt = await runClient("add", ["x", "--id", "t1"], env({ token: TOKEN }));
    expect(withIt.code).toBe(0);
    expect(h!.getTask("t1")).not.toBeNull();
  });

  it("passes on HAMILTON's own reason when the task is refused", async () => {
    await boot();
    await runClient("add", ["first", "--id", "same"], env());
    const again = await runClient("add", ["second", "--id", "same"], env());
    expect(again.code).toBe(1);
    expect(again.out).toBe("Not added: Task same is already on the board.");
  });

  it("explains when the service isn't running", async () => {
    const r = await runClient("add", ["x"], { url: "http://127.0.0.1:1", fetch, now: () => 0 });
    expect(r.code).toBe(1);
    expect(r.out).toContain("Can't reach HAMILTON");
  });

  it("never sends a request for bad arguments (property)", () => {
    fc.assert(
      fc.property(fc.string().filter((s) => !PRIORITIES.includes(s as never)), (bad) => {
        const r = parseAddArgs(["title", "--priority", bad], 0);
        return "error" in r;
      }),
    );
    expect(parseAddArgs([], 0)).toEqual({ error: "The task needs a title." });
    expect(parseAddArgs(["a", "b"], 0)).toHaveProperty("error");
    expect(parseAddArgs(["a", "--url", "x"], 0)).toEqual({ error: "Unknown option --url." });
  });
});

describe("hamilton status", () => {
  it("prints the board in plain English", async () => {
    await boot();
    h!.addTask({ id: "r1", title: "Routine refactor", priority: "normal" }, 0);
    h!.addTask({ id: "c1", title: "Clean up docs", priority: "can_wait" }, 0);
    h!.nextTask("agent-a", 1);
    h!.saveProgress("agent-a", "r1", { stepId: "s1", stepName: "Renamed the helpers" }, 2);
    const r = await runClient("status", [], env());
    expect(r.code).toBe(0);
    expect(r.out).toContain("HAMILTON is on. 1 of 2 agents working.");
    expect(r.out).toContain('agent-a: r1 "Routine refactor" (normal, last saved: Renamed the helpers)');
    expect(r.out).toContain('c1 "Clean up docs" (can wait, waiting)');
  });

  it("works without the token on a protected service, because reading is open", async () => {
    await boot(TOKEN);
    const r = await runClient("status", [], env());
    expect(r.code).toBe(0);
    expect(r.out).toContain("nothing waiting");
  });
});
