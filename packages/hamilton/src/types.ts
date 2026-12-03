import type { AlarmLevel } from "./alarm-reference.js";

export type Priority = "critical" | "normal" | "can_wait";
export type Status = "waiting" | "running" | "paused" | "held" | "done";
export type Mode = "on" | "off";

export const PRIORITIES: readonly Priority[] = ["critical", "normal", "can_wait"];

export interface SavePoint {
  idx: number;
  stepId: string;
  stepName: string;
  commit: string | null;
  time: number;
}

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  status: Status;
  owner: string | null;
  /** The agent that held this task when it went silent (status "held"). */
  lastOwner: string | null;
  /** Agent that will receive this task at its next check-in (load shedding). */
  reservedFor: string | null;
  seq: number;
  enqueuedAt: number;
  waitingSince: number;
  completedSteps: string[];
  savePoint: SavePoint | null;
  /** A step that was started (start_step) but never saved. It may or may not have taken effect. */
  pendingStep: PendingStep | null;
}
export interface PendingStep {
  stepId: string;
  stepName: string;
  /** The same for every attempt of this step. Pass it to the outside service so a repeat is ignored. */
  idempotencyKey: string;
  startedAt: number;
  attempts: number;
}
export type StartResult =
  | { kind: "go"; idempotencyKey: string | null; attempt: number; retry: boolean }
  | { kind: "done" }
  | { kind: "refused"; reason: string };

export interface Agent {
  name: string;
  lastCheckIn: number;
  rateLimitedUntil: number | null;
}

export interface Alarm {
  id: number;
  time: number;
  code: number;
  display: string;
  level: AlarmLevel;
  sentence: string;
  whatToDo: string;
  taskId: string | null;
  agent: string | null;
}

export type LogKind =
  | "added"
  | "started"
  | "paused"
  | "held"
  | "resumed"
  | "saved"
  | "done"
  | "crashed"
  | "rate_limit"
  | "mode"
  | "note";

export interface LogEntry {
  id: number;
  time: number;
  kind: LogKind;
  sentence: string;
  taskId: string | null;
  agent: string | null;
}

export type BoardEvent =
  | { type: "alarm"; alarm: Alarm }
  | { type: "log"; entry: LogEntry }
  | { type: "board" };

export interface TaskInput {
  id: string;
  title: string;
  priority: Priority;
}

export type AddResult = { ok: true; task: Task } | { ok: false; reason: string };

export interface Assignment {
  kind: "task";
  task: Task;
  /** Steps already done and trusted. The agent must skip these. */
  completedSteps: string[];
  resumeFrom: SavePoint | null;
  /** Set when this hand-out paused another task to make room. */
  pausedTaskId?: string;
}

export interface NoTask {
  kind: "none";
  reason: string;
}

export type NextResult = Assignment | NoTask;

export type WhereResult =
  | { kind: "resume"; task: Task; completedSteps: string[]; savePoint: SavePoint | null }
  | { kind: "fresh" };

export type SaveResult =
  | { ok: true; message: string; switchInstruction?: string }
  | { ok: false; reason: string };

export interface HamiltonOptions {
  /** Path to the SQLite file, or ":memory:". */
  path: string;
  capacity?: number;
  /** An agent silent this long is treated as crashed. Default 120000. */
  silenceMs?: number;
  /** Time waited that earns +1 effective priority. Default 30000. */
  agingMs?: number;
  /** How long a rate-limit hold lasts at least. Default 30000. */
  rateLimitHoldMs?: number;
}

export interface Board {
  now: number;
  mode: Mode;
  capacity: number;
  tasks: (Task & { effectivePriority: number })[];
  agents: Agent[];
  alarms: Alarm[];
  log: LogEntry[];
}
