import { runScenario } from "./runner.js";
import type { RunResult, Scenario, ScenarioReport } from "./types.js";

export function runAll(scenarios: Scenario[]): ScenarioReport[] {
  return scenarios.map((scenario) => ({
    scenario,
    on: runScenario(scenario, true),
    off: runScenario(scenario, false),
  }));
}

export const allPassed = (reports: ScenarioReport[]) => reports.every((r) => r.on.checks.every((c) => c.pass));

const worst = (r: RunResult): string => {
  const v = Object.values(r.criticalLatency);
  if (v.length === 0) return "n/a";
  const m = Math.max(...v);
  return m === Infinity ? "never" : `${m * 10}s`;
};

/** One plain-English markdown report. Ticks are 10 seconds of simulated time. */
export function renderMarkdown(reports: ScenarioReport[]): string {
  const lines: string[] = ["# SimSup report", ""];
  lines.push(
    "Each scenario runs twice against scripted agents (no AI): once with HAMILTON on, once off. One tick is 10 simulated seconds.",
    "",
    "| Scenario | HAMILTON on | Urgent work done in (on) | Urgent work done in (off) | Steps redone after crashes (on) | (off) |",
    "| --- | --- | --- | --- | --- | --- |",
  );
  for (const r of reports) {
    const pass = r.on.checks.every((c) => c.pass);
    lines.push(
      `| ${r.scenario.name} | ${pass ? "PASS" : "FAIL"} | ${worst(r.on)} | ${worst(r.off)} | ${r.on.repeatedAny} | ${r.off.repeatedAny} |`,
    );
  }
  lines.push("");
  for (const r of reports) {
    lines.push(`## ${r.scenario.name}`, "", r.scenario.description, "");
    for (const c of r.on.checks) lines.push(`- ${c.pass ? "PASS" : "FAIL"}: ${c.name} (${c.detail})`);
    lines.push(
      "",
      `With HAMILTON off: ${r.off.allDone ? "everything finished" : "some tasks never finished"} in ${r.off.ticks * 10}s, ${r.off.repeatedAny} steps redone, no alarms.`,
      "",
    );
  }
  return lines.join("\n");
}
