import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Hamilton } from "hamilton";
import { startService, type RunningService } from "hamilton-mcp";
import { run } from "./run.js";

const sample = join(dirname(fileURLToPath(import.meta.url)), "..", "sample-app");
const scripts = join(sample, "scripts");

let h: Hamilton;
let svc: RunningService;

beforeEach(async () => {
  h = new Hamilton({ path: ":memory:", capacity: 3 });
  svc = await startService({ hamilton: h, port: 0, now: () => 0, sweepEveryMs: 0 });
});
afterEach(async () => {
  await svc.close();
  h.close();
});

/** Three agents busy, then an urgent task arrives: Agent C is told to switch. */
function flagAgentC() {
  h.addTask({ id: "10", title: "Fix sidebar", priority: "normal" }, 0);
  h.addTask({ id: "11", title: "Add tests", priority: "normal" }, 0);
  h.addTask({ id: "12", title: "Update the README", priority: "can_wait" }, 0);
  for (const a of ["Agent A", "Agent B", "Agent C"]) h.nextTask(a, 0);
  h.addTask({ id: "13", title: "Fix: login accepts an empty password", priority: "critical" }, 1);
}

const env = (agent?: string, url = svc.url) => ({ HAMILTON_URL: url, HAMILTON_AGENT: agent ?? "" });
const ask = (args: string[], agent: string | undefined, url?: string) =>
  run("node", [join(scripts, "ask-hamilton.mjs"), ...args], { env: env(agent, url), input: JSON.stringify({ cwd: tmpdir() }) });

describe("ask-hamilton.mjs (the interrupt line)", () => {
  it("prints the switch instruction for the flagged agent", async () => {
    flagAgentC();
    const r = await ask([], "Agent C");
    expect(r.code).toBe(0);
    expect(r.stdout.trim()).toBe("HAMILTON says: Save your work and switch to Task 13.");
  });

  it("prints nothing for an agent that was not flagged", async () => {
    flagAgentC();
    const r = await ask([], "Agent A");
    expect(r).toMatchObject({ code: 0, stdout: "" });
  });

  it("in --stop mode prints the documented block decision, so Kiro gives the agent one more turn", async () => {
    flagAgentC();
    const r = await ask(["--stop"], "Agent C");
    expect(r.code).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.decision).toBe("block");
    expect(out.reason).toContain("switch to Task 13");
    const a = await ask(["--stop"], "Agent A");
    expect(a.code).toBe(0);
    expect(a.stdout.trim()).toBe("");
  });

  it("never breaks the agent when HAMILTON is down", async () => {
    const r = await ask([], "Agent C", "http://127.0.0.1:1");
    expect(r).toMatchObject({ code: 0, stdout: "" });
  });

  it("prints nothing when it does not know the agent's name", async () => {
    flagAgentC();
    const r = await ask([], undefined);
    expect(r).toMatchObject({ code: 0, stdout: "" });
  });

  it("reads the agent name from .hamilton-agent", async () => {
    flagAgentC();
    const dir = mkdtempSync(join(tmpdir(), "agentdir-"));
    writeFileSync(join(dir, ".hamilton-agent"), "Agent C\n");
    const r = await run("node", [join(scripts, "ask-hamilton.mjs")], {
      env: { HAMILTON_URL: svc.url, HAMILTON_AGENT: "" },
      input: JSON.stringify({ cwd: dir }),
    });
    expect(r.stdout).toContain("Task 13");
  });
});

describe("git post-commit hook (automatic save points)", () => {
  async function repo(agent = "Agent A") {
    const dir = mkdtempSync(join(tmpdir(), "repo-"));
    const git = (...a: string[]) => run("git", a, { cwd: dir });
    await git("init", "-q");
    await git("config", "user.email", "a@example.com");
    await git("config", "user.name", "A");
    writeFileSync(join(dir, ".hamilton-agent"), agent);
    const inst = await run("sh", [join(scripts, "install-git-hooks.sh")], { cwd: dir });
    expect(inst.code).toBe(0);
    const commit = async (message: string, file = "f.txt") => {
      writeFileSync(join(dir, file), message);
      await git("add", ".");
      return run("git", ["commit", "-q", "-m", message], { cwd: dir, env: { HAMILTON_URL: svc.url } });
    };
    const head = async () => (await git("rev-parse", "HEAD")).stdout.trim();
    return { dir, commit, head };
  }

  it("records a save point from a commit message with a step line", async () => {
    h.addTask({ id: "5", title: "Fix search", priority: "normal" }, 0);
    h.nextTask("Agent A", 0);
    const r = await repo();
    const out = await r.commit("step: tests written\n\ntask: 5");
    expect(out.code).toBe(0);
    const sp = h.getTask("5")!.savePoint!;
    expect(sp).toMatchObject({ stepId: "tests-written", stepName: "tests written" });
    expect(sp.commit).toBe(await r.head());
  });

  it("ignores ordinary commits", async () => {
    h.addTask({ id: "5", title: "x", priority: "normal" }, 0);
    h.nextTask("Agent A", 0);
    const r = await repo();
    await r.commit("fix typo");
    expect(h.getTask("5")!.completedSteps).toEqual([]);
  });

  it("never blocks a commit when HAMILTON is unreachable", async () => {
    const r = await repo();
    writeFileSync(join(r.dir, "g.txt"), "x");
    await run("git", ["add", "."], { cwd: r.dir });
    const out = await run("git", ["commit", "-q", "-m", "step: s\n\ntask: 9"], { cwd: r.dir, env: { HAMILTON_URL: "http://127.0.0.1:1" } });
    expect(out.code).toBe(0);
  });

  it("does not overwrite someone else's post-commit hook", async () => {
    const dir = mkdtempSync(join(tmpdir(), "repo2-"));
    await run("git", ["init", "-q"], { cwd: dir });
    mkdirSync(join(dir, ".git", "hooks"), { recursive: true });
    writeFileSync(join(dir, ".git", "hooks", "post-commit"), "#!/bin/sh\necho mine\n");
    const r = await run("sh", [join(scripts, "install-git-hooks.sh")], { cwd: dir });
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("already exists");
  });
});

describe("against a hosted HAMILTON that needs a write token", () => {
  const TOKEN = "a-long-enough-test-token-1234";
  let hosted: RunningService;
  let he: Hamilton;

  beforeEach(async () => {
    he = new Hamilton({ path: ":memory:", capacity: 3 });
    hosted = await startService({ hamilton: he, port: 0, now: () => 0, sweepEveryMs: 0, writeToken: TOKEN });
    for (const [id, p] of [["10", "normal"], ["11", "normal"], ["12", "can_wait"]] as const) he.addTask({ id, title: id, priority: p }, 0);
    for (const a of ["Agent A", "Agent B", "Agent C"]) he.nextTask(a, 0);
    he.addTask({ id: "13", title: "urgent", priority: "critical" }, 1);
  });
  afterEach(async () => {
    await hosted.close();
    he.close();
  });

  const askAs = (agent: string, token?: string, args: string[] = []) =>
    run("node", [join(scripts, "ask-hamilton.mjs"), ...args], {
      env: { HAMILTON_URL: hosted.url, HAMILTON_AGENT: agent, HAMILTON_TOKEN: token ?? "" },
      input: JSON.stringify({ cwd: tmpdir() }),
    });

  it("delivers the switch instruction when it has the token", async () => {
    const r = await askAs("Agent C", TOKEN);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain("switch to Task 13");
  });

  it("stays silent and harmless without the token, and never prints a token", async () => {
    const r = await askAs("Agent C", undefined, []);
    expect(r).toMatchObject({ code: 0, stdout: "" });
    const wrong = await askAs("Agent C", "wrong-token-wrong-token");
    expect(wrong).toMatchObject({ code: 0, stdout: "" });
    expect(wrong.stdout + wrong.stderr).not.toContain("wrong-token");
  });

  it("the Stop route also needs the token, so it never keeps the agent working by mistake", async () => {
    expect((await askAs("Agent C", undefined, ["--stop"])).stdout.trim()).toBe("");
    expect(JSON.parse((await askAs("Agent C", TOKEN, ["--stop"])).stdout).decision).toBe("block");
  });

  it("records a git save point with the token, and says so plainly without it", async () => {
    he.saveProgress("Agent A", "10", { stepId: "warm", stepName: "warm" }, 2);
    const dir = mkdtempSync(join(tmpdir(), "repo-tok-"));
    const git = (...a: string[]) => run("git", a, { cwd: dir });
    await git("init", "-q");
    await git("config", "user.email", "a@example.com");
    await git("config", "user.name", "A");
    writeFileSync(join(dir, ".hamilton-agent"), "Agent A");
    await run("sh", [join(scripts, "install-git-hooks.sh")], { cwd: dir });
    const commit = async (file: string, message: string, token?: string) => {
      writeFileSync(join(dir, file), message);
      await git("add", ".");
      return run("git", ["commit", "-q", "-m", message], { cwd: dir, env: { HAMILTON_URL: hosted.url, HAMILTON_TOKEN: token ?? "" } });
    };
    const without = await commit("a.txt", "step: no token\n\ntask: 10");
    expect(without.code).toBe(0); // a commit is never blocked
    expect(without.stderr + without.stdout).toContain("needs a write token");
    expect(he.getTask("10")!.completedSteps).toEqual(["warm"]);
    await commit("b.txt", "step: with token\n\ntask: 10", TOKEN);
    expect(he.getTask("10")!.completedSteps).toEqual(["warm", "with-token"]);
  });
});
