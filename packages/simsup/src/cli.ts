import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadScenarios } from "./scenario.js";
import { allPassed, renderMarkdown, runAll } from "./report.js";
import { recordScenario } from "./record.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [cmd] = process.argv.slice(2);
if (cmd === "record") {
  // Writes the dashboard's bundled replay: the App 2 demo, HAMILTON on and off.
  const demo = loadScenarios(join(root, "scenarios")).find((s) => s.name === "app2_demo");
  if (!demo) throw new Error("scenarios/09-app2-demo.json not found");
  const out = join(root, "..", "dashboard", "public", "recordings");
  mkdirSync(out, { recursive: true });
  const rec = recordScenario(demo);
  writeFileSync(join(out, "app2-demo.json"), JSON.stringify(rec) + "\n");
  console.log(`Recorded ${rec.runs.on.frames.length} frames with HAMILTON on, ${rec.runs.off.frames.length} off.`);
  process.exit(0);
}
if (cmd !== "report") {
  console.error("Usage: pnpm --filter simsup report | record");
  process.exit(1);
}
const reports = runAll(loadScenarios(join(root, "scenarios")));
const md = renderMarkdown(reports);
writeFileSync(join(root, "report.md"), md + "\n");
writeFileSync(join(root, "report.json"), JSON.stringify(reports.map((r) => ({ name: r.scenario.name, on: r.on, off: r.off })), null, 2) + "\n");
console.log(md);
process.exit(allPassed(reports) ? 0 : 1);
