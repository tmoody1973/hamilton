// Turn what the real 1969 software did into agent tasks for HAMILTON. Pure and browser-safe.
import type { EmulatorRun, HamiltonClass, TranslatedTask } from "./types.js";

/** The program's priority number: the top five bits of the slot's priority word (octal 30110 is priority 12, 27110 is 11, 03304 is 1). */
export const apolloPriorityNumber = (priorityOctal: string): number => parseInt(priorityOctal, 8) >> 10;

/**
 * Our mapping from the program's 0-31 priority to HAMILTON's three classes. This is a choice, stated on screen:
 * 24 and up is critical, 12 to 23 is normal, below 12 can wait. The keyboard job runs at 12, so it is "normal".
 */
export const hamiltonClassFor = (n: number): HamiltonClass => (n >= 24 ? "critical" : n >= 12 ? "normal" : "can_wait");

/** Plain-English title for a job name found in the assembly source. Unresolved names are keyboard jobs already under way. */
export const titleFor = (job: string): string =>
  job === "CHARIN" || job === "CHARIN (under way)" ? "Keyboard handler" : job === "ENDBSUB1" ? "Display routine" : job === "1/ACCSET" ? "Autopilot setup" : job;
const median = (xs: number[]): number | null => {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
};

/** Used only if no job in a run finished, which would leave nothing to measure. */
export const FALLBACK_DURATION_CYCLES = 2000;

interface Open { set: number; priority: string; job: string; start: number }

/**
 * Rebuild each job's life from the recorded slots: a slot going from free to in use is an arrival,
 * and back to free is a finish. The request that found no free slot (it raised the 1202) is added at the alarm.
 */
export function translate(run: EmulatorRun): TranslatedTask[] {
  const open = new Map<number, Open>();
  const done: { set: number; priority: string; job: string; start: number; end: number | null }[] = [];
  const names = new Map<number, string>();

  for (const s of run.samples) {
    const busy = new Map(s.busy.map((b) => [b.set, b]));
    for (const [set, o] of open) {
      // A slot that is freed and refilled between two readings shows up as a changed priority: that is a new job.
      if (!busy.has(set) || busy.get(set)!.priority !== o.priority) {
        done.push({ ...o, end: s.c });
        open.delete(set);
      }
    }
    for (const [set, b] of busy) {
      if (b.job !== "running now") names.set(set, b.job);
      if (!open.has(set)) open.set(set, { set, priority: b.priority, job: b.job, start: s.c });
      else if (b.job !== "running now") open.get(set)!.job = b.job;
    }
  }
  const clearedAt = run.restart?.cycle ?? run.endCycle;
  for (const o of open.values()) done.push({ ...o, end: null });
  done.sort((a, b) => a.start - b.start || a.set - b.set);

  const finished = done.filter((j) => j.end !== null).map((j) => j.end! - j.start);
  const typical = median(finished) ?? FALLBACK_DURATION_CYCLES;
  // A slot's job name is only readable before the job starts. "running now" and unresolved names are jobs already under way;
  // at the keyboard priority (12) that is the keyboard handler, the only job the recording starts there from a key press.
  const nameFor = (j: { set: number; job: string; priority: string }) => {
    if (j.job !== "running now" && j.job !== "(no label nearby)") return j.job;
    const known = names.get(j.set);
    if (known && known !== "(no label nearby)") return known;
    return apolloPriorityNumber(j.priority) === 12 ? "CHARIN (under way)" : "job under way";
  };

  const tasks: TranslatedTask[] = done.map((j, i) => {
    const pri = apolloPriorityNumber(j.priority);
    const job = nameFor(j);
    return {
      id: `t${i + 1}`,
      apolloSet: j.set,
      apolloPriority: pri,
      apolloJob: job,
      hamiltonPriority: hamiltonClassFor(pri),
      title: `${pri !== 12 && job.startsWith("CHARIN") ? `Slot job, priority ${pri}` : titleFor(job)} #${i + 1}`,
      arriveCycle: j.start,
      durationCycles: j.end !== null ? Math.max(1, j.end - j.start) : typical,
      durationAssumed: j.end === null,
      overflowRequest: false,
      apolloOutcome: j.end !== null ? "finished" : "cleared by the restart",
    };
  });

  if (run.alarm) {
    // The request that raised the alarm asked for the same kind of job as its neighbours.
    const like = [...tasks].reverse().find((t) => t.apolloJob.startsWith("CHARIN")) ?? tasks.at(-1);
    const pri = like?.apolloPriority ?? 12;
    tasks.push({
      id: `t${tasks.length + 1}`,
      apolloSet: -1,
      apolloPriority: pri,
      apolloJob: "CHARIN",
      hamiltonPriority: hamiltonClassFor(pri),
      title: `Keyboard handler #${tasks.length + 1}`,
      arriveCycle: run.alarm.cycle,
      durationCycles: typical,
      durationAssumed: true,
      overflowRequest: true,
      apolloOutcome: "refused (no free slot)",
    });
  }
  void clearedAt;
  return tasks.sort((a, b) => a.arriveCycle - b.arriveCycle || a.apolloSet - b.apolloSet).map((t, i) => ({ ...t, id: `t${i + 1}` }));
}
