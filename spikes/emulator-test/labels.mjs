import { readFileSync } from "node:fs";
import { ADDR } from "./slots.mjs";

// Label lookup from the assembly of reference/apollo-11 (build/listing.txt): address within bank -> candidate labels.
const labelsAt = new Map(); // "bank:addr" for banked code, "fixed:addr" for fixed-fixed code
for (const line of readFileSync("build/listing.txt", "utf8").split("\n")) {
  // Fixed columns in yaYUL's listing: location at 15, label at 46..64, instruction from 65.
  if (!/^\s*\d+,\d+:/.test(line)) continue;
  const m = /^([0-7]+),(\d{4})$/.exec(line.slice(15, 26).trim());
  const label = line.slice(46, 65).trim();
  if (!m || !/^[A-Z0-9][A-Z0-9.\/*+-]*$/.test(label) || /^(EBANK=|BANK|COUNT)/.test(label)) continue;
  const a = parseInt(m[2], 8), bank = parseInt(m[1], 8);
  const key = a >= 0o4000 ? `fixed:${a}` : `${bank}:${a}`;
  if (!labelsAt.has(key)) labelsAt.set(key, label);
}
// BANKSET holds the fixed bank in bits 10-14. LOC is the job's resume address, one past its entry point sometimes, so show the nearest label at or below.
export const nameOf = (loc, bankset) => {
  const a = loc & 0o7777, bank = (bankset >> 10) & 0o37;
  // Banks 0o40 and up are reached through the super-bank bit, so BANKSET shows 0o30-0o37 for them. Try both.
  for (let d = 0; d <= 12; d++) {
    for (const b of bank >= 0o30 ? [bank, bank + 0o10] : [bank]) {
      const key = a - d >= 0o4000 ? `fixed:${a - d}` : `${b}:${a - d}`;
      if (labelsAt.has(key)) return d === 0 ? labelsAt.get(key) : `${labelsAt.get(key)}+${d}`;
    }
  }
  return "(no label nearby)";
};

