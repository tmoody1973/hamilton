import type { Priority } from "hamilton";

export interface ScenarioTask {
  id: string;
  title: string;
  priority: Priority;
  /** How many steps the agent works through before the task is done. */
  steps: number;
  arriveAt?: number;
}

/** The eight attacks SimSup can throw at HAMILTON. */
export type Attack =
  | { type: "flood"; at: number; count: number; priority: Priority; steps?: number; idPrefix?: string }
  | { type: "urgent"; at: number; id: string; title: string; steps?: number }
  | { type: "crash"; agent: string; at: number; downTicks?: number; when?: "before_save" | "after_save"; step?: string; taskId?: string }
  | { type: "bad_data"; at: number }
  | { type: "bad_save"; at: number; taskId?: string }
  | { type: "rate_limit"; at: number; agent: string }
  | { type: "kill_hamilton"; at: number }
  | { type: "all_at_once"; at: number };

export const ATTACK_TYPES = [
  "flood",
  "urgent",
  "crash",
  "bad_data",
  "bad_save",
  "rate_limit",
  "kill_hamilton",
  "all_at_once",
] as const;

export interface Expectations {
  /** Default true. */
  allDone?: boolean;
  /** Alarm codes that must be raised at least once. */
  alarms?: number[];
  /** Number of garbled tasks the board must refuse. */
  rejected?: number;
  /** Every critical task must finish within this many ticks of arriving. */
  criticalWithin?: number;
}

export interface Scenario {
  name: string;
  description: string;
  capacity: number;
  agents: string[];
  tasks: ScenarioTask[];
  attacks: Attack[];
  expect: Expectations;
}

export interface Check {
  name: string;
  pass: boolean;
  detail: string;
}

export interface RunResult {
  scenario: string;
  hamilton: "on" | "off";
  ticks: number;
  allDone: boolean;
  /** Ticks from arrival to done, per critical task. */
  criticalLatency: Record<string, number>;
  alarms: number[];
  rejected: number;
  /** Times a step that was already saved ran again. */
  repeatedSaved: number;
  /** Times any step ran again (work lost to crashes). */
  repeatedAny: number;
  maxRunning: number;
  /** Attacks that never found a target. */
  unapplied: string[];
  checks: Check[];
}

export interface ScenarioReport {
  scenario: Scenario;
  on: RunResult;
  off: RunResult;
}
