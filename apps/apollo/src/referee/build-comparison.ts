// Usage: pnpm --filter apollo referee:build
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildComparison } from "./compare.js";
import type { EmulatorData } from "./types.js";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "referee");
const data = JSON.parse(readFileSync(join(dir, "emulator-runs.json"), "utf8")) as EmulatorData;
const out = buildComparison(data);
writeFileSync(join(dir, "comparison.json"), JSON.stringify(out) + "\n");
for (const r of out.runs) {
  const c = r.scoreboard.reduce((n, s) => ((n[s.result] = (n[s.result] ?? 0) + 1), n), {} as Record<string, number>);
  console.log(`${r.id.padEnd(16)} tasks ${String(r.tasks.length).padStart(3)}  HAMILTON alarms ${r.hamilton.events.filter((e) => e.kind === "alarm").length}  max waiting ${r.hamilton.maxWaiting}  score: ${JSON.stringify(c)}`);
}
console.log("wrote referee/comparison.json");
