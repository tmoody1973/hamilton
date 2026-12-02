// Replay mode: pretend agents (plain scripts, no AI, no Kiro login) run the App 2 demo.
// They talk to a real HAMILTON service through the real MCP tools, make real git commits,
// and use a fake clock, so the same script gives the same board every time.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { Hamilton, type Board, type Priority } from "hamilton";
import { startService, type RunningService } from "hamilton-mcp";
import { simsupRoutes } from "simsup";

const here = dirname(fileURLToPath(import.meta.url));
const TICK_MS = 10_000;

interface Step {
  id: string;
  name: string;
}
interface BacklogTask {
  id: string;
  title: string;
  priority: Priority;
  steps: Step[];
}

export interface ReplayOptions {
  /** Turn HAMILTON off for the comparison take. */
  hamiltonOff?: boolean;
  /** Port for the service. 4141 lets the dashboard watch. 0 picks a free port. */
  port?: number;
  /** Real milliseconds to wait between ticks, so people can watch. 0 runs flat out. */
  tickDelayMs?: number;
  /** Print a line for each important moment. */
  log?: (line: string) => void;
  /** Keep the service running after the script ends (for the dashboard). */
  keepAlive?: boolean;
  /**
   * How many ticks (10 simulated seconds each) the crashed agent stays down. Default 4: a quick restart,
   * so the new session asks "where was I?". 13 or more passes the 2-minute silence rule, so HAMILTON
   * holds the task and another agent picks it up.
   */
  crashDownTicks?: number;
}

export interface ReplayResult {
  board: Board;
  /** Tick when each task finished. */
  doneAtTick: Record<string, number>;
  /** Every step an agent did, in order. */
  executions: { agent: string; task: string; step: string; tick: number; repeat: boolean }[];
  /** The alarm sentences, in order. */
  alarms: string[];
  /** Plain statements about what happened, for the console and the tests. */
  story: string[];
  service: RunningService | null;
  close: () => Promise<void>;
}

const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, "utf8")) as T;

/** A tiny git repo where every step is a real commit with fixed dates, so hashes repeat. */
class Repo {
  readonly dir = mkdtempSync(join(tmpdir(), "hamilton-replay-"));
  constructor() {
    this.git("init", "-q", "-b", "main");
    this.git("config", "user.email", "replay@example.com");
    this.git("config", "user.name", "Replay agent");
    writeFileSync(join(this.dir, "README.md"), "# Sample to-do app\n");
    this.commitAll("Initial commit");
  }
  private git(...args: string[]): string {
    return execFileSync("git", args, {
      cwd: this.dir,
      encoding: "utf8",
      env: { ...process.env, GIT_AUTHOR_DATE: "2026-11-30T12:00:00Z", GIT_COMMITTER_DATE: "2026-11-30T12:00:00Z" },
    }).trim();
  }
  private commitAll(message: string): string {
    this.git("add", "-A");
    this.git("commit", "-q", "--allow-empty", "-m", message);
    return this.git("rev-parse", "HEAD");
  }
  commitStep(agent: string, task: string, step: Step, tick: number): string {
    const file = join(this.dir, "work", `task-${task}`, `${step.id}.md`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `# ${step.name}\n\nTask ${task}, by ${agent}, tick ${tick}.\n`);
    return this.commitAll(`step: ${step.name}\n\ntask: ${task}\nagent: ${agent}`);
  }
  destroy(): void {
    rmSync(this.dir, { recursive: true, force: true });
  }
}

interface AgentState {
  name: string;
  client: Client | null;
  /** Steps this agent did in its current session. A crash wipes this, like a chat's memory. */
  mine: Set<string>;
  task: string | null;
  /** Steps HAMILTON said were already done (from the tool answer). */
  skip: Set<string>;
  downUntil: number;
  /** Last tick this agent was silent from, to explain the ghost. */
  crashedAtTick: number | null;
  /** The agent's latest commit, which the final "done" save carries. */
  lastCommit: string | null;
}

type ToolData = {
  kind?: string;
  task?: { id: string };
  completedSteps?: string[];
  pausedTaskId?: string;
};

export async function runReplay(opts: ReplayOptions = {}): Promise<ReplayResult> {
  const say = opts.log ?? (() => {});
  const backlog = readJson<{ tasks: BacklogTask[] }>(join(here, "..", "backlog.json")).tasks;
  const urgent = readJson<BacklogTask>(join(here, "..", "urgent.json"));
  const stepsOf = new Map<string, Step[]>(backlog.map((t) => [t.id, t.steps]));
  stepsOf.set(urgent.id, urgent.steps);
  const FLOOD = 30;
  const floodSteps: Step[] = [
    { id: "plan-written", name: "Plan written" },
    { id: "tests-passing", name: "Tests passing" },
  ];

  let tick = 0;
  const h = new Hamilton({ path: ":memory:", capacity: 3 });
  if (opts.hamiltonOff) h.setMode("off", 0);
  const service = await startService({
    hamilton: h,
    port: opts.port ?? 0,
    now: () => tick * TICK_MS,
    sweepEveryMs: 0,
    extraRoutes: simsupRoutes(h, () => tick * TICK_MS),
  });
  const repo = new Repo();
  const story: string[] = [];
  const executions: ReplayResult["executions"] = [];
  const doneAtTick: Record<string, number> = {};
  const ran = new Set<string>();
  const note = (line: string) => {
    story.push(line);
    say(line);
  };

  const connect = async (): Promise<Client> => {
    const c = new Client({ name: "replay-agent", version: "0" });
    await c.connect(new StreamableHTTPClientTransport(new URL(`${service.url}/mcp`)));
    return c;
  };
  const call = async (a: AgentState, name: string, args: Record<string, unknown>): Promise<{ text: string; data: ToolData }> => {
    const r = (await a.client!.callTool({ name, arguments: { agent: a.name, ...args } })) as { content: { text: string }[] };
    const text = r.content[0]?.text ?? "";
    let data: ToolData = {};
    try {
      data = JSON.parse(r.content[1]?.text ?? "{}") as ToolData;
    } catch {
      /* the second item is optional */
    }
    return { text, data };
  };
  const post = (path: string, body: unknown) =>
    fetch(`${service.url}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

  const agents: AgentState[] = ["Agent A", "Agent B", "Agent C"].map((name) => ({
    name,
    client: null,
    mine: new Set(),
    task: null,
    skip: new Set(),
    downUntil: -1,
    crashedAtTick: null,
    lastCommit: null,
  }));

  /** Take what HAMILTON handed back and set the agent up to work on it. */
  const adopt = (a: AgentState, d: ToolData) => {
    a.task = d.task?.id ?? null;
    a.skip = new Set(d.completedSteps ?? []);
    if (d.pausedTaskId) note(`${a.name} paused Task ${d.pausedTaskId} (progress saved) and took Task ${a.task}.`);
  };
  const startSession = async (a: AgentState) => {
    a.client = await connect();
    a.mine = new Set();
    const w = await call(a, "where_was_i", {});
    if (w.data.kind === "resume") {
      adopt(a, w.data);
      note(`${a.name} asked "where was I?" and carried on with Task ${a.task}, skipping ${a.skip.size} finished step(s).`);
    } else {
      const n = await call(a, "next_task", {});
      if (n.data.kind === "task") adopt(a, n.data);
    }
  };

  // The crash: Agent C goes silent right after saving "Tests written" on the urgent task.
  let crashDone = false;
  let flaggedAt: number | null = null;
  const CRASH_TASK = urgent.id;
  const CRASH_AFTER = "tests-written";
  const CRASH_DOWN_TICKS = opts.crashDownTicks ?? 4; // the silence rule is 12 ticks (2 minutes)

  const finishTick = async () => {
    const wait = opts.tickDelayMs ?? 0;
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  };

  try {
    // Tick 0: the whole backlog is on the board before the agents start, as on a real team.
    // (Adding normal tasks while every agent is busy would pause routine work and raise 1202 early.)
    for (const t of backlog) await post("/tasks", { id: t.id, title: t.title, priority: t.priority });
    for (const a of agents) await startSession(a);
    note(`The backlog has ${backlog.length} routine tasks. Agents A, B and C each took one.`);

    for (tick = 1; tick < 600; tick++) {
      h.sweep(tick * TICK_MS);

      if (tick === 3) {
        await post("/simsup/fire", { type: "flood", count: FLOOD, priority: "can_wait" });
        // Flood tasks need steps too.
        for (let i = 1; i <= FLOOD; i++) stepsOf.set(`flood-${i}`, floodSteps);
        note(`SimSup dumped ${FLOOD} extra routine tasks on the board.`);
      }
      if (tick === 6) {
        await post("/simsup/fire", { type: "urgent", id: urgent.id, title: urgent.title });
        flaggedAt = tick;
        note(`Urgent Task ${urgent.id} arrived: "${urgent.title}". Every agent is busy.`);
      }

      for (const a of agents) {
        if (tick < a.downUntil) continue;
        if (a.client === null) {
          await startSession(a);
          continue;
        }

        // The interrupt line: what the hook would ask after each tool call.
        const u = (await (await fetch(`${service.url}/urgent?agent=${encodeURIComponent(a.name)}`)).text()).trim();
        if (u) {
          note(`HAMILTON, via ${a.name}'s hook: "${u}".`);
          const n = await call(a, "next_task", {});
          if (n.data.kind === "task") adopt(a, n.data);
          continue;
        }

        // Is the task I think I hold still mine? (A silent agent may have lost it.)
        if (a.task !== null) {
          const t = h.getTask(a.task);
          if (!t || t.owner !== a.name || t.status !== "running") a.task = null;
        }
        if (a.task === null) {
          const n = await call(a, "next_task", {});
          if (n.data.kind === "task") adopt(a, n.data);
          continue;
        }

        const steps = stepsOf.get(a.task) ?? floodSteps;
        const step = steps.find((s) => !a.skip.has(s.id) && !a.mine.has(`${a.task}/${s.id}`));
        if (!step) {
          await call(a, "save_progress", { task_id: a.task, step_id: "done", step_name: "done", ...(a.lastCommit ? { git_commit: a.lastCommit } : {}) });
          doneAtTick[a.task] = tick;
          if (a.task === urgent.id) note(`Task ${urgent.id} is done. Tests are passing.`);
          a.task = null;
          continue;
        }

        const key = `${a.task}/${step.id}`;
        executions.push({ agent: a.name, task: a.task, step: step.id, tick, repeat: ran.has(key) });
        ran.add(key);
        a.mine.add(key);
        const commit = repo.commitStep(a.name, a.task, step, tick);
        a.lastCommit = commit;
        await call(a, "save_progress", { task_id: a.task, step_id: step.id, step_name: step.name, git_commit: commit });

        if (!crashDone && a.task === CRASH_TASK && step.id === CRASH_AFTER) {
          crashDone = true;
          a.client = null;
          a.task = null;
          a.downUntil = tick + CRASH_DOWN_TICKS;
          a.crashedAtTick = tick;
          note(`SimSup shut ${a.name} down right after it saved "${step.name}".`);
        }
      }

      await finishTick();
      const live = h.listTasks().filter((t) => t.status !== "done");
      if (tick > 6 && live.length === 0 && flaggedAt !== null) break;
    }

    let closed = false;
    const end = tick * TICK_MS;
    const board = h.getBoard(end);
    const result: ReplayResult = {
      board,
      doneAtTick,
      executions,
      alarms: board.alarms.map((x) => x.sentence),
      story,
      service,
      close: async () => {
        if (closed) return;
        closed = true;
        for (const a of agents) await a.client?.close().catch(() => {});
        await service.close();
        h.close();
        repo.destroy();
      },
    };
    if (!opts.keepAlive) await result.close();
    return result;
  } catch (err) {
    for (const a of agents) await a.client?.close().catch(() => {});
    await service.close();
    h.close();
    repo.destroy();
    throw err;
  }
}
