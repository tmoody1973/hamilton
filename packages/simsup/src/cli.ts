import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadScenarios } from "./scenario.js";
import { allPassed, renderMarkdown, runAll } from "./report.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [cmd] = process.argv.slice(2);
if (cmd !== "report") {
  console.error("Usage: pnpm --filter simsup report");
  process.exit(1);
}
const reports = runAll(loadScenarios(join(root, "scenarios")));
const md = renderMarkdown(reports);
writeFileSync(join(root, "report.md"), md + "\n");
writeFileSync(join(root, "report.json"), JSON.stringify(reports.map((r) => ({ name: r.scenario.name, on: r.on, off: r.off })), null, 2) + "\n");
console.log(md);
process.exit(allPassed(reports) ? 0 : 1);
