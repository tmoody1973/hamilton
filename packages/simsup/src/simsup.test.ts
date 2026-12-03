import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { allPassed, renderMarkdown, runAll } from "./report.js";
import { runScenario } from "./runner.js";
import { expandAttacks, loadScenarios, parseScenario } from "./scenario.js";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "scenarios");
const scenarios = loadScenarios(dir);

describe("simsup", () => {
  it("ships a scenario for every attack", () => {
    const types = new Set(scenarios.flatMap((s) => s.attacks.map((a) => a.type)));
    for (const t of ["flood", "urgent", "crash", "bad_data", "bad_save", "rate_limit", "kill_hamilton", "all_at_once"]) {
      expect(types.has(t as never), t).toBe(true);
    }
  });

  it("rejects malformed scenario files with a clear message", () => {
    expect(() => parseScenario({}, "x.json")).toThrow(/x.json: needs a name/);
    expect(() => parseScenario({ name: "a", description: "", capacity: 0 }, "x.json")).toThrow(/capacity/);
    expect(() =>
      parseScenario({ name: "a", description: "", capacity: 1, agents: ["A"], tasks: [], attacks: [{ type: "meteor", at: 1 }] }, "x.json"),
    ).toThrow(/bad attack/);
  });

  it("expands all_at_once into the seven attacks", () => {
    const s = scenarios.find((x) => x.name === "all_at_once")!;
    expect(expandAttacks(s).map((a) => a.type).sort()).toEqual(
      ["bad_data", "bad_save", "crash", "flood", "kill_hamilton", "rate_limit", "urgent"].sort(),
    );
  });

  it("passes every scenario with HAMILTON on", () => {
    const reports = runAll(scenarios);
    for (const r of reports) {
      for (const c of r.on.checks) expect(c.pass, `${r.scenario.name}: ${c.name} (${c.detail})`).toBe(true);
    }
    expect(allPassed(reports)).toBe(true);
  });

  it("beats HAMILTON-off on urgent work and on work lost to a crash", () => {
    const demo = scenarios.find((s) => s.name === "app2_demo")!;
    const on = runScenario(demo, true);
    const off = runScenario(demo, false);
    expect(on.criticalLatency["13"]).toBeLessThan(off.criticalLatency["13"]!);
    expect(on.repeatedAny).toBeLessThan(off.repeatedAny);
    expect(on.alarms).toContain(1202);
    expect(off.alarms).toEqual([]);
  });

  it("fails a scenario whose expectation is not met", () => {
    const s = { ...scenarios.find((x) => x.name === "flood")!, expect: { alarms: [1105] } };
    expect(runScenario(s, true).checks.some((c) => !c.pass)).toBe(true);
  });

  it("is deterministic", () => {
    const s = scenarios.find((x) => x.name === "all_at_once")!;
    const a = runScenario(s, true);
    const b = runScenario(s, true);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("renders a plain report", () => {
    const md = renderMarkdown(runAll(scenarios.slice(0, 2)));
    expect(md).toContain("# SimSup report");
    expect(md).toContain("PASS");
  });
});
