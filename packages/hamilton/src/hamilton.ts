// HAMILTON engine. Plain TypeScript, no AI calls. Time is always passed in.
// The whole board lives in SQLite, so a restart of HAMILTON loses nothing.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { LIVE_CODES, referenceFor } from "./alarm-reference.js";
import { sentence1105, sentence1107, sentence1202, sentence1202Waiting } from "./alarms.js";
import {
  PRIORITIES,
  type AddResult,
  type Agent,
  type Alarm,
  type Assignment,
  type Board,
  type BoardEvent,
  type HamiltonOptions,
  type LogEntry,
  type LogKind,
  type Mode,
  type NextResult,
  type Priority,
  type PendingStep,
  SavePoint,
  StartResult,
  type SaveResult,
  type Status,
  type Task,
  type TaskInput,
  type WhereResult,
} from "./types.js";

// Vite cannot resolve "node:sqlite", so load it at runtime.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
type Db = InstanceType<typeof DatabaseSync>;
type Row = Record<string, unknown>;

/** Base priority weights. */
export const BASE_PRIORITY: Record<Priority, number> = { critical: 100, normal: 50, can_wait: 10 };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS agents (
  name TEXT PRIMARY KEY,
  last_check_in INTEGER NOT NULL,
  rate_limited_until INTEGER
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  owner TEXT,
  last_owner TEXT,
  reserved_for TEXT,
  seq INTEGER NOT NULL UNIQUE,
  enqueued_at INTEGER NOT NULL,
  waiting_since INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS save_points (
  task_id TEXT NOT NULL,
  idx INTEGER NOT NULL,
  step_id TEXT NOT NULL,
  step_name TEXT NOT NULL,
  git_commit TEXT,
  time INTEGER NOT NULL,
  checksum TEXT NOT NULL,
  PRIMARY KEY (task_id, idx)
);
CREATE TABLE IF NOT EXISTS step_starts (
  task_id TEXT NOT NULL,
  step_id TEXT NOT NULL,
  step_name TEXT NOT NULL,
  agent TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL,
  PRIMARY KEY (task_id, step_id)
);
CREATE TABLE IF NOT EXISTS alarms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time INTEGER NOT NULL,
  code INTEGER NOT NULL,
  level TEXT NOT NULL,
  sentence TEXT NOT NULL,
  what_to_do TEXT NOT NULL,
  task_id TEXT,
  agent TEXT
);
CREATE TABLE IF NOT EXISTS log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time INTEGER NOT NULL,
  kind TEXT NOT NULL,
  sentence TEXT NOT NULL,
  task_id TEXT,
  agent TEXT
);
`;

/** Stable idempotency key for one step of one task: the same on every attempt, in every session, after any restart. */
export function idempotencyKey(taskId: string, stepId: string): string {
  return "hamilton-" + createHash("sha256").update(JSON.stringify(["step", taskId, stepId])).digest("hex").slice(0, 24);
}
function checksum(taskId: string, idx: number, stepId: string, stepName: string, commit: string | null, time: number): string {
  return createHash("sha256")
    .update(JSON.stringify([taskId, idx, stepId, stepName, commit, time]))
    .digest("hex")
    .slice(0, 16);
}

export class Hamilton {
  private db: Db;
  private readonly path: string;
  private depth = 0;
  private pending: BoardEvent[] = [];
  private listeners = new Set<(e: BoardEvent) => void>();
  readonly silenceMs: number;
  readonly agingMs: number;
  readonly rateLimitHoldMs: number;

  constructor(opts: HamiltonOptions) {
    this.path = opts.path;
    this.db = this.open();
    this.silenceMs = opts.silenceMs ?? 120_000;
    this.agingMs = opts.agingMs ?? 30_000;
    this.rateLimitHoldMs = opts.rateLimitHoldMs ?? 30_000;
    if (this.getMeta("capacity") === null) this.setMeta("capacity", String(opts.capacity ?? 3));
    if (this.getMeta("mode") === null) this.setMeta("mode", "on");
  }

  private open(): Db {
    const db = new DatabaseSync(this.path);
    if (this.path !== ":memory:") db.exec("PRAGMA journal_mode = WAL;");
    db.exec(SCHEMA);
    return db;
  }

  /**
   * Close and reopen the database, as if HAMILTON itself had been killed and started again.
   * For SimSup's kill_hamilton attack. Needs a file database.
   */
  restart(): void {
    if (this.path === ":memory:") throw new Error("An in-memory board cannot survive a restart. Use a file.");
    this.db.close();
    this.depth = 0;
    this.pending = [];
    this.db = this.open();
  }

  close(): void {
    this.db.close();
  }

  subscribe(listener: (e: BoardEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // ---------------------------------------------------------------- settings

  get mode(): Mode {
    return this.getMeta("mode") === "off" ? "off" : "on";
  }

  get capacity(): number {
    return Number(this.getMeta("capacity") ?? 3);
  }

  setMode(mode: Mode, now: number): void {
    this.mutate(() => {
      this.setMeta("mode", mode);
      this.log(now, "mode", mode === "on" ? "HAMILTON is on." : "HAMILTON is off. Work is handed out in arrival order with no save points.", null, null);
    });
  }

  /**
   * Wipe the board back to a clean demo state: no tasks, save points, agents, alarms or log.
   * The slot count stays; HAMILTON goes back to "on". For the hosted demo, which clears itself
   * after it has been idle.
   */
  reset(now: number): void {
    this.mutate(() => {
      for (const table of ["save_points", "step_starts", "alarms", "log", "tasks", "agents"]) this.db.exec(`DELETE FROM ${table}`);
      this.setMeta("mode", "on");
      this.log(now, "mode", "The demo board was cleared. HAMILTON is on.", null, null);
    });
  }

  setCapacity(n: number): void {
    if (!Number.isInteger(n) || n < 1) throw new Error("capacity must be a whole number of at least 1");
    this.mutate(() => this.setMeta("capacity", String(n)));
  }

  // ------------------------------------------------------------------- tasks

  addTask(input: TaskInput, now: number): AddResult {
    const reason = this.validate(input);
    if (reason) return { ok: false, reason };
    return this.mutate(() => {
      const seq = Number((this.db.prepare("SELECT COALESCE(MAX(seq),0)+1 AS n FROM tasks").get() as Row).n);
      this.db
        .prepare(
          "INSERT INTO tasks (id,title,priority,status,owner,last_owner,reserved_for,seq,enqueued_at,waiting_since) VALUES (?,?,?,?,?,?,?,?,?,?)",
        )
        .run(input.id, input.title, input.priority, "waiting", null, null, null, seq, now, now);
      this.log(now, "added", `Task ${input.id} "${input.title}" added as ${input.priority.replace("_", " ")}.`, input.id, null);
      if (this.mode === "on") this.shed(this.mustGet(input.id), now);
      return { ok: true as const, task: this.mustGet(input.id) };
    });
  }

  private validate(input: TaskInput): string | null {
    if (!input || typeof input !== "object") return "The task is missing.";
    if (typeof input.id !== "string" || input.id.trim() === "") return "The task needs an id.";
    if (typeof input.title !== "string" || input.title.trim() === "") return "The task needs a title.";
    if (input.title.length > 200) return "The title is longer than 200 characters.";
    if (!PRIORITIES.includes(input.priority)) return `Priority must be one of: ${PRIORITIES.join(", ")}.`;
    if (this.getTask(input.id)) return `Task ${input.id} is already on the board.`;
    return null;
  }

  getTask(id: string): Task | null {
    const row = this.db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Row | undefined;
    return row ? this.toTask(row) : null;
  }

  /** Every task, oldest first. */
  listTasks(): Task[] {
    return this.allTasks();
  }

  private mustGet(id: string): Task {
    const t = this.getTask(id);
    if (!t) throw new Error(`Task ${id} vanished`);
    return t;
  }

  private toTask(row: Row): Task {
    const id = row.id as string;
    const sps = this.savePointRows(id);
    const last = sps[sps.length - 1];
    return {
      id,
      title: row.title as string,
      priority: row.priority as Priority,
      status: row.status as Status,
      owner: (row.owner as string | null) ?? null,
      lastOwner: (row.last_owner as string | null) ?? null,
      reservedFor: (row.reserved_for as string | null) ?? null,
      seq: Number(row.seq),
      enqueuedAt: Number(row.enqueued_at),
      waitingSince: Number(row.waiting_since),
      completedSteps: sps.map((s) => s.step_id as string),
      savePoint: last ? this.toSavePoint(last) : null,
      pendingStep: this.pendingStepFor(id),
    };
  }

  private pendingStepFor(taskId: string): PendingStep | null {
    const r = this.db.prepare("SELECT * FROM step_starts WHERE task_id = ? ORDER BY started_at, step_id LIMIT 1").get(taskId) as Row | undefined;
    if (!r) return null;
    return {
      stepId: r.step_id as string,
      stepName: r.step_name as string,
      idempotencyKey: idempotencyKey(taskId, r.step_id as string),
      startedAt: Number(r.started_at),
      attempts: Number(r.attempts),
    };
  }

  /**
   * Apollo: PHASE_TABLE_MAINTENANCE.agc PHASCHNG (comment at 84-86) records a program's phase before it runs a
   * restartable section, so a restart resumes at the recorded phase. start_step records the step the same way,
   * before the step runs, so a crash in the middle is known afterwards.
   *
   * Call before a step that changes the outside world (a refund, an email, a deploy).
   * Returns a key that is the same for every attempt, so a service that honors idempotency keys
   * ignores a repeat. This closes the window between a side effect and its save point.
   */
  startStep(agent: string, taskId: string, step: { stepId: string; stepName: string }, now: number): StartResult {
    return this.mutate(() => {
      this.touch(agent, now);
      this.sweepInner(now);
      const task = this.getTask(taskId);
      if (!task) return { kind: "refused" as const, reason: `There is no task ${taskId}.` };
      if (task.owner !== agent || task.status !== "running") return { kind: "refused" as const, reason: `${agent} is not holding task ${taskId}.` };
      if (typeof step?.stepId !== "string" || step.stepId.trim() === "" || step.stepId === "done") {
        return { kind: "refused" as const, reason: "A step needs a step id (and \"done\" is not a step)." };
      }
      if (this.mode === "off") return { kind: "go" as const, idempotencyKey: null, attempt: 1, retry: false };
      if (task.completedSteps.includes(step.stepId)) return { kind: "done" as const };
      const prev = this.db.prepare("SELECT attempts FROM step_starts WHERE task_id = ? AND step_id = ?").get(taskId, step.stepId) as Row | undefined;
      const attempt = prev ? Number(prev.attempts) + 1 : 1;
      this.db
        .prepare("INSERT INTO step_starts (task_id,step_id,step_name,agent,started_at,attempts) VALUES (?,?,?,?,?,?) ON CONFLICT(task_id,step_id) DO UPDATE SET agent=excluded.agent, attempts=excluded.attempts")
        .run(taskId, step.stepId, step.stepName ?? step.stepId, agent, now, attempt);
      if (prev) this.log(now, "resumed", `${agent} is retrying "${step.stepName ?? step.stepId}" on "${task.title}" (attempt ${attempt}) with the same key, so the outside service can ignore a repeat.`, taskId, agent);
      return { kind: "go" as const, idempotencyKey: idempotencyKey(taskId, step.stepId), attempt, retry: !!prev };
    });
  }

  private toSavePoint(r: Row): SavePoint {
    return {
      idx: Number(r.idx),
      stepId: r.step_id as string,
      stepName: r.step_name as string,
      commit: (r.git_commit as string | null) ?? null,
      time: Number(r.time),
    };
  }

  private savePointRows(taskId: string): Row[] {
    return this.db.prepare("SELECT * FROM save_points WHERE task_id = ? ORDER BY idx").all(taskId) as Row[];
  }

  effectivePriority(task: Task, now: number): number {
    return BASE_PRIORITY[task.priority] + Math.floor(Math.max(0, now - task.waitingSince) / this.agingMs);
  }

  private allTasks(): Task[] {
    return (this.db.prepare("SELECT * FROM tasks ORDER BY seq").all() as Row[]).map((r) => this.toTask(r));
  }

  /** An overload is over when an agent is free and no task is waiting or paused. */
  private endOverloadIfOver(): void {
    if (this.getMeta("overload") !== "1") return;
    const waiting = Number((this.db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE status IN ('waiting','paused')").get() as Row).n);
    if (waiting === 0 && this.runningCount() < this.capacity) this.setMeta("overload", "0");
  }
  private runningCount(): number {
    return Number((this.db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE status='running'").get() as Row).n);
  }

  private runningFor(agent: string): Task | null {
    const row = this.db.prepare("SELECT * FROM tasks WHERE status='running' AND owner = ?").get(agent) as Row | undefined;
    return row ? this.toTask(row) : null;
  }

  private reservedTaskFor(agent: string): Task | null {
    const row = this.db.prepare("SELECT * FROM tasks WHERE reserved_for = ? AND status != 'done'").get(agent) as Row | undefined;
    return row ? this.toTask(row) : null;
  }

  /** Open tasks, best first. */
  private openTasks(now: number): Task[] {
    const open = this.allTasks().filter(
      (t) => (t.status === "waiting" || t.status === "paused" || t.status === "held") && t.reservedFor === null,
    );
    if (this.mode === "off") return open.sort((a, b) => a.seq - b.seq);
    return open.sort((a, b) => this.effectivePriority(b, now) - this.effectivePriority(a, now) || a.seq - b.seq);
  }

  // ---------------------------------------------------------------- agents

  private touch(agent: string, now: number): void {
    const row = this.db.prepare("SELECT * FROM agents WHERE name = ?").get(agent) as Row | undefined;
    if (!row) {
      this.db.prepare("INSERT INTO agents (name,last_check_in,rate_limited_until) VALUES (?,?,NULL)").run(agent, now);
      return;
    }
    const until = row.rate_limited_until as number | null;
    // A check-in before the hold ends is a heartbeat only. It does not lift the hold.
    const next = until !== null && now >= until ? null : until;
    this.db.prepare("UPDATE agents SET last_check_in = ?, rate_limited_until = ? WHERE name = ?").run(now, next, agent);
  }

  private isHeld(agent: string, now: number): boolean {
    const row = this.db.prepare("SELECT rate_limited_until AS u FROM agents WHERE name = ?").get(agent) as Row | undefined;
    const u = row?.u as number | null | undefined;
    return u !== null && u !== undefined && now < u;
  }

  /** Treat agents silent for `silenceMs` as crashed. Safe to call any time. */
  sweep(now: number): void {
    this.mutate(() => this.sweepInner(now));
  }

  private sweepInner(now: number): void {
    const silent = this.db
      .prepare("SELECT name FROM agents WHERE ? - last_check_in >= ?")
      .all(now, this.silenceMs) as Row[];
    for (const a of silent) {
      const name = a.name as string;
      const running = this.runningFor(name);
      const reserved = this.reservedTaskFor(name);
      if (reserved) {
        this.db.prepare("UPDATE tasks SET reserved_for = NULL WHERE id = ?").run(reserved.id);
      }
      if (running) {
        if (this.mode === "on") {
          this.db
            .prepare("UPDATE tasks SET status='held', owner=NULL, last_owner=?, waiting_since=? WHERE id=?")
            .run(name, now, running.id);
          this.log(
            now,
            "crashed",
            `${name} went silent for ${Math.round(this.silenceMs / 60000)} minutes. "${running.title}" is held with its progress saved and can go to another agent.`,
            running.id,
            name,
          );
        } else {
          this.db.prepare("DELETE FROM save_points WHERE task_id = ?").run(running.id);
          this.db
            .prepare("UPDATE tasks SET status='waiting', owner=NULL, last_owner=NULL, waiting_since=? WHERE id=?")
            .run(now, running.id);
          this.log(now, "crashed", `${name} went silent. "${running.title}" goes back in line and starts over.`, running.id, name);
        }
      }
    }
  }

  // ------------------------------------------------------------- hand-outs

  nextTask(agent: string, now: number): NextResult {
    return this.mutate(() => {
      this.touch(agent, now);
      this.sweepInner(now);

      const reserved = this.reservedTaskFor(agent);
      if (reserved) {
        const victim = this.runningFor(agent);
        if (victim) {
          this.db
            .prepare("UPDATE tasks SET status='paused', owner=NULL, last_owner=NULL, waiting_since=? WHERE id=?")
            .run(now, victim.id);
          this.log(
            now,
            "paused",
            `${agent} paused "${victim.title}" (progress saved) to take "${reserved.title}".`,
            victim.id,
            agent,
          );
        }
        const a = this.assign(reserved.id, agent, now);
        return victim ? { ...a, pausedTaskId: victim.id } : a;
      }

      const current = this.runningFor(agent);
      if (current) return this.describe(current.id, now, agent);

      if (this.isHeld(agent, now)) {
        return { kind: "none", reason: `${agent} hit a rate limit. Wait a little, then ask again.` } as const;
      }
      if (this.runningCount() >= this.capacity) {
        return { kind: "none", reason: "Every slot is busy right now." } as const;
      }
      const best = this.openTasks(now)[0];
      if (!best) return { kind: "none", reason: "Nothing waiting right now." } as const;
      return this.assign(best.id, agent, now);
    });
  }

  private assign(taskId: string, agent: string, now: number): Assignment {
    const before = this.mustGet(taskId);
    this.db
      .prepare("UPDATE tasks SET status='running', owner=?, last_owner=NULL, reserved_for=NULL WHERE id=?")
      .run(agent, taskId);
    const resumed = before.status === "paused" || before.status === "held";
    this.log(
      now,
      resumed ? "resumed" : "started",
      resumed
        ? `${agent} picked up "${before.title}" and continues from its saved progress.`
        : `${agent} started "${before.title}".`,
      taskId,
      agent,
    );
    return this.describe(taskId, now, agent);
  }

  /** Verify save points, then describe the task for the agent. */
  private describe(taskId: string, now: number, agent: string): Assignment {
    if (this.mode === "on") this.verifySavePoints(taskId, now, agent);
    const task = this.mustGet(taskId);
    return { kind: "task", task, completedSteps: task.completedSteps, resumeFrom: task.savePoint };
  }

  // ------------------------------------------------------------ save points

  /**
   * Walk a task's save points in order. A bad row (wrong checksum, gap, or repeated step)
   * and everything after it is deleted, and alarm 1107 is raised.
   * Apollo: FRESH_START_AND_RESTART.agc PTBAD (347-348).
   */
  private verifySavePoints(taskId: string, now: number, agent: string | null): boolean {
    const rows = this.savePointRows(taskId);
    const seen = new Set<string>();
    let bad = -1;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]!;
      const ok =
        Number(r.idx) === i &&
        !seen.has(r.step_id as string) &&
        r.checksum ===
          checksum(
            taskId,
            Number(r.idx),
            r.step_id as string,
            r.step_name as string,
            (r.git_commit as string | null) ?? null,
            Number(r.time),
          );
      if (!ok) {
        bad = i;
        break;
      }
      seen.add(r.step_id as string);
    }
    if (bad < 0) return true;
    this.db.prepare("DELETE FROM save_points WHERE task_id = ? AND idx >= ?").run(taskId, Number(rows[bad]!.idx));
    const lastGood = bad > 0 ? rows[bad - 1]! : null;
    const task = this.mustGet(taskId);
    this.raiseAlarm(
      1107,
      sentence1107({ title: task.title, resumeStepName: lastGood ? (lastGood.step_name as string) : null }),
      now,
      taskId,
      agent,
    );
    return false;
  }

  saveProgress(
    agent: string,
    taskId: string,
    step: { stepId: string; stepName: string; commit?: string | null },
    now: number,
  ): SaveResult {
    return this.mutate(() => {
      this.touch(agent, now);
      this.sweepInner(now);
      const task = this.getTask(taskId);
      if (!task) return { ok: false as const, reason: `There is no task ${taskId}.` };
      if (task.owner !== agent || task.status !== "running") {
        return { ok: false as const, reason: `${agent} is not holding task ${taskId}, so nothing was saved.` };
      }
      if (typeof step?.stepId !== "string" || step.stepId.trim() === "" || typeof step.stepName !== "string") {
        return { ok: false as const, reason: "A save needs a step id and a step name." };
      }
      const finishing = step.stepId === "done";

      if (this.mode === "on") {
        this.verifySavePoints(taskId, now, agent);
        const rows = this.savePointRows(taskId);
        if (!rows.some((r) => r.step_id === step.stepId)) {
          const idx = rows.length;
          const commit = step.commit ?? null;
          this.db
            .prepare(
              "INSERT INTO save_points (task_id,idx,step_id,step_name,git_commit,time,checksum) VALUES (?,?,?,?,?,?,?)",
            )
            .run(taskId, idx, step.stepId, step.stepName, commit, now, checksum(taskId, idx, step.stepId, step.stepName, commit, now));
        }
      }

      this.db.prepare("DELETE FROM step_starts WHERE task_id = ? AND step_id = ?").run(taskId, step.stepId);
      if (finishing) {
        this.db.prepare("DELETE FROM step_starts WHERE task_id = ?").run(taskId);
        this.db.prepare("UPDATE tasks SET status='done', owner=NULL WHERE id=?").run(taskId);
        this.log(now, "done", `${agent} finished "${task.title}".`, taskId, agent);
      } else if (this.mode === "on") {
        this.log(now, "saved", `${agent} saved progress on "${task.title}": ${step.stepName}.`, taskId, agent);
      }

      const reserved = this.reservedTaskFor(agent);
      return {
        ok: true as const,
        message: "saved",
        ...(reserved ? { switchInstruction: `Save your work and switch to Task ${reserved.id}` } : {}),
      };
    });
  }

  whereWasI(agent: string, now: number): WhereResult {
    return this.mutate(() => {
      this.touch(agent, now);
      this.sweepInner(now);
      const current = this.runningFor(agent);
      if (current) {
        const a = this.describe(current.id, now, agent);
        return { kind: "resume" as const, task: a.task, completedSteps: a.completedSteps, savePoint: a.resumeFrom };
      }
      if (this.mode === "on" && this.runningCount() < this.capacity) {
        const row = this.db
          .prepare("SELECT id FROM tasks WHERE status='held' AND last_owner = ? ORDER BY seq LIMIT 1")
          .get(agent) as Row | undefined;
        if (row) {
          const a = this.assign(row.id as string, agent, now);
          return { kind: "resume" as const, task: a.task, completedSteps: a.completedSteps, savePoint: a.resumeFrom };
        }
      }
      return { kind: "fresh" as const };
    });
  }

  // ----------------------------------------------------------- load shedding

  /**
   * When every slot is full and a more important task arrives, reserve it for the agent
   * running the least important task and raise 1202.
   * Apollo: EXECUTIVE.agc 207-208 (1202), CHANG1 (72) and JOBSLEEP (90).
   */
  private shed(arrived: Task, now: number): void {
    if (this.runningCount() < this.capacity) return;
    const candidates = this.allTasks().filter(
      (t) =>
        t.status === "running" &&
        t.owner !== null &&
        BASE_PRIORITY[arrived.priority] > BASE_PRIORITY[t.priority] &&
        this.reservedTaskFor(t.owner) === null,
    );
    if (candidates.length === 0) {
      // Nothing can be paused for this task, so it waits. The 1969 Executive raised 1202 here too (no free core set).
      // Once per overload, so a flood does not bury the board in alarms.
      if (this.getMeta("overload") !== "1") {
        this.setMeta("overload", "1");
        this.raiseAlarm(1202, sentence1202Waiting({ title: arrived.title }), now, arrived.id, null, "Nothing. The task waits its turn and nothing is lost.");
      }
      return;
    }
    candidates.sort((a, b) => this.effectivePriority(a, now) - this.effectivePriority(b, now) || b.seq - a.seq);
    const victim = candidates[0]!;
    this.db.prepare("UPDATE tasks SET reserved_for = ? WHERE id = ?").run(victim.owner, arrived.id);
    this.raiseAlarm(
      1202,
      sentence1202({ urgentTitle: arrived.title, victimTitle: victim.title, agent: victim.owner! }),
      now,
      arrived.id,
      victim.owner,
    );
  }

  /** The interrupt line: what should this agent do right now, if anything? */
  urgent(agent: string, now: number): string | null {
    return this.mutate(() => {
      this.touch(agent, now);
      this.sweepInner(now);
      const reserved = this.reservedTaskFor(agent);
      return reserved ? `Save your work and switch to Task ${reserved.id}` : null;
    });
  }

  // ---------------------------------------------------------------- overload

  reportOverload(
    agent: string,
    note: string,
    reason: string | null | undefined,
    now: number,
  ): { alarm: Alarm | null; message: string } {
    return this.mutate(() => {
      this.touch(agent, now);
      this.sweepInner(now);
      if (reason === "rate_limit") {
        this.db
          .prepare("UPDATE agents SET rate_limited_until = ? WHERE name = ?")
          .run(now + this.rateLimitHoldMs, agent);
        const current = this.runningFor(agent);
        const alarm = this.raiseAlarm(1105, sentence1105({ agent }), now, current?.id ?? null, agent);
        return { alarm, message: alarm.sentence };
      }
      const message = `Noted: ${agent} reports overload${note ? ` (${note})` : ""}.`;
      this.log(now, "note", message, null, agent);
      return { alarm: null, message };
    });
  }

  // ------------------------------------------------------------- alarms, log

  private raiseAlarm(code: number, sentence: string, now: number, taskId: string | null, agent: string | null, whatToDo?: string): Alarm {
    const ref = referenceFor(code);
    if (!ref || !LIVE_CODES.has(code)) throw new Error(`Alarm ${code} is not live and cannot be raised.`);
    if (ref.level === "stopped" && taskId && this.getTask(taskId)?.status === "running") {
      throw new Error(`A stopped alarm cannot be raised while task ${taskId} is running.`);
    }
    const info = this.db
      .prepare("INSERT INTO alarms (time,code,level,sentence,what_to_do,task_id,agent) VALUES (?,?,?,?,?,?,?)")
      .run(now, code, ref.level, sentence, whatToDo ?? ref.whatToDo, taskId, agent);
    const alarm: Alarm = {
      id: Number(info.lastInsertRowid),
      time: now,
      code,
      display: ref.display,
      level: ref.level,
      sentence,
      whatToDo: whatToDo ?? ref.whatToDo,
      taskId,
      agent,
    };
    this.pending.push({ type: "alarm", alarm });
    return alarm;
  }

  private log(now: number, kind: LogKind, sentence: string, taskId: string | null, agent: string | null): void {
    const info = this.db
      .prepare("INSERT INTO log (time,kind,sentence,task_id,agent) VALUES (?,?,?,?,?)")
      .run(now, kind, sentence, taskId, agent);
    const entry: LogEntry = { id: Number(info.lastInsertRowid), time: now, kind, sentence, taskId, agent };
    this.pending.push({ type: "log", entry });
  }

  // ---------------------------------------------------------------- snapshot

  getBoard(now: number): Board {
    const tasks = this.allTasks().map((t) => ({ ...t, effectivePriority: this.effectivePriority(t, now) }));
    const agents = (this.db.prepare("SELECT * FROM agents ORDER BY name").all() as Row[]).map(
      (r): Agent => ({
        name: r.name as string,
        lastCheckIn: Number(r.last_check_in),
        rateLimitedUntil: (r.rate_limited_until as number | null) ?? null,
      }),
    );
    const alarms = (this.db.prepare("SELECT * FROM alarms ORDER BY id").all() as Row[]).map(
      (r): Alarm => {
        const ref = referenceFor(Number(r.code));
        return {
          id: Number(r.id),
          time: Number(r.time),
          code: Number(r.code),
          display: ref?.display ?? String(r.code),
          level: r.level as Alarm["level"],
          sentence: r.sentence as string,
          whatToDo: r.what_to_do as string,
          taskId: (r.task_id as string | null) ?? null,
          agent: (r.agent as string | null) ?? null,
        };
      },
    );
    const log = (this.db.prepare("SELECT * FROM log ORDER BY id").all() as Row[]).map(
      (r): LogEntry => ({
        id: Number(r.id),
        time: Number(r.time),
        kind: r.kind as LogKind,
        sentence: r.sentence as string,
        taskId: (r.task_id as string | null) ?? null,
        agent: (r.agent as string | null) ?? null,
      }),
    );
    return { now, mode: this.mode, capacity: this.capacity, tasks, agents, alarms, log };
  }

  /**
   * For SimSup's bad_save attack only: damage the newest save point of a task.
   * Returns false if the task has no save point.
   */
  corruptLatestSavePoint(taskId: string): boolean {
    const row = this.db.prepare("SELECT MAX(idx) AS m FROM save_points WHERE task_id = ?").get(taskId) as Row;
    if (row.m === null || row.m === undefined) return false;
    this.db.prepare("UPDATE save_points SET checksum = 'damaged' WHERE task_id = ? AND idx = ?").run(taskId, Number(row.m));
    this.emitNow([{ type: "board" }]);
    return true;
  }

  // ------------------------------------------------------------------ plumbing

  private getMeta(key: string): string | null {
    const r = this.db.prepare("SELECT value FROM meta WHERE key = ?").get(key) as Row | undefined;
    return r ? (r.value as string) : null;
  }

  private setMeta(key: string, value: string): void {
    this.db.prepare("INSERT INTO meta (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, value);
  }

  /** Run fn in a transaction. Events are delivered only after the outermost commit. */
  private mutate<T>(fn: () => T): T {
    if (this.depth > 0) return fn();
    this.depth++;
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const out = fn();
      this.endOverloadIfOver();
      this.db.exec("COMMIT");
      this.depth--;
      const events = this.pending;
      this.pending = [];
      this.emitNow([...events, { type: "board" }]);
      return out;
    } catch (err) {
      this.db.exec("ROLLBACK");
      this.depth--;
      this.pending = [];
      throw err;
    }
  }

  private emitNow(events: BoardEvent[]): void {
    for (const e of events) {
      for (const l of this.listeners) {
        try {
          l(e);
        } catch {
          // A broken listener must not break the engine.
        }
      }
    }
  }
}
