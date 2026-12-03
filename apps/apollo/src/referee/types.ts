// Types for the Referee. Browser-safe: nothing here imports the HAMILTON engine.

/** One recorded run of the real Luminary 099 in the emulator. Written by spikes/emulator-test/export-referee-runs.mjs. */
export interface EmulatorRun {
  id: string;
  params: { gapCycles: number; stealPercent: number; keyInterruptsPerSecond: number };
  /** Cycle numbers at which a key interrupt was sent. */
  presses: number[];
  /** Job slots in use, recorded whenever they or the alarm registers change. */
  samples: { c: number; busy: { set: number; priority: string; job: string }[]; failreg: string[] }[];
  alarm: { cycle: number; press: number; code: string; failreg: string[] } | null;
  restart: { cycle: number; cyclesAfterAlarm: number; lamps: { ch11: string; ch163: string } } | null;
  endCycle: number;
}

export interface EmulatorData {
  about: string;
  cycleMicroseconds: number;
  slotsInTheProgram: number;
  emulator: { name: string; version: string; license: string; note: string };
  rom: { file: string; sha256: string; wordsMatchingAssembledSource: string };
  addresses: string;
  generatedBy: string;
  runs: EmulatorRun[];
}

export type HamiltonClass = "critical" | "normal" | "can_wait";

/** A 1969 job, as the emulator showed it, and the agent task that stands in for it. */
export interface TranslatedTask {
  id: string;
  /** Which of the program's job slots held it. */
  apolloSet: number;
  /** The program's own priority number (the top bits of the slot's priority word). */
  apolloPriority: number;
  /** What the job is, from the assembly source. */
  apolloJob: string;
  hamiltonPriority: HamiltonClass;
  title: string;
  arriveCycle: number;
  durationCycles: number;
  /** True when the real job never finished (the restart cleared it) or never got a slot, so its duration is a stand-in. */
  durationAssumed: boolean;
  /** True for the request that found no free slot and raised the 1202. */
  overflowRequest: boolean;
  /** What the real software did with it. */
  apolloOutcome: "finished" | "cleared by the restart" | "refused (no free slot)";
}

export type HamiltonEvent =
  | { c: number; kind: "arrive"; taskId: string }
  | { c: number; kind: "start"; taskId: string; agent: string }
  | { c: number; kind: "finish"; taskId: string; agent: string }
  | { c: number; kind: "alarm"; code: string; level: string; sentence: string };

export interface HamiltonRun {
  capacity: number;
  events: HamiltonEvent[];
  maxRunning: number;
  maxWaiting: number;
  tasksLost: number;
  finishedAllAt: number | null;
}

export type Verdict = "match" | "differs" | "on_purpose";

export interface ScoreRow {
  id: string;
  decision: string;
  apollo: string;
  hamilton: string;
  result: Verdict;
}

export interface Comparison {
  id: string;
  params: EmulatorRun["params"];
  tasks: TranslatedTask[];
  hamilton: HamiltonRun;
  scoreboard: ScoreRow[];
}

export interface ComparisonData {
  about: string;
  assumptions: string[];
  runs: Comparison[];
}
