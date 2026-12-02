import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseShift } from "../desk/shift.js";
import { checkShift } from "./check-citations.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..", "..");
const dir = join(here, "..", "..", "shifts");
let bad = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
  try {
    const shift = parseShift(JSON.parse(readFileSync(join(dir, f), "utf8")));
    const problems = checkShift(shift, root);
    if (problems.length === 0) console.log(`PASS ${f}: ${shift.records.length} record(s), every citation found in reference/apollo-11`);
    for (const p of problems) {
      bad++;
      console.error(`FAIL ${f} ${p.record}: ${p.message}`);
    }
  } catch (e) {
    bad++;
    console.error(`FAIL ${f}: ${(e as Error).message}`);
  }
}
process.exit(bad ? 1 : 0);
