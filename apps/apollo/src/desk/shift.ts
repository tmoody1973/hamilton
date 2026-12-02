import { CHECK_NAMES, type Shift } from "./types.js";

/** Check a shift file's shape. Throws a message that names the problem. Does not check the 1969 citations; see shift/check-citations. */
export function parseShift(raw: unknown): Shift {
  const fail = (m: string): never => {
    throw new Error(`Shift file: ${m}`);
  };
  const s = raw as Partial<Shift> | null;
  if (!s || typeof s !== "object") return fail("not an object");
  for (const k of ["id", "title", "apolloCommit"] as const) if (typeof s[k] !== "string" || !s[k]) fail(`needs "${k}"`);
  for (const k of ["fuelStart", "checkCost", "maxCitations", "restartWindow"] as const) {
    if (typeof s[k] !== "number" || !(s[k]! >= 0)) fail(`"${k}" must be a number of at least 0`);
  }
  if (!Array.isArray(s.bingo) || s.bingo.length !== 2) fail('"bingo" must be two numbers');
  if (!Array.isArray(s.rulebookCodes) || s.rulebookCodes.length === 0) fail('needs "rulebookCodes"');
  for (const list of ["rules", "bulletins"] as const) {
    if (!Array.isArray(s[list])) fail(`needs "${list}"`);
    for (const r of s[list]!) {
      if (!r.id || !r.title || !r.text || typeof r.effectiveAt !== "number") fail(`bad rule in "${list}": ${JSON.stringify(r)}`);
      if (!["guidance", "stopped", "checks", "continuity"].includes(r.kind)) fail(`rule ${r.id} has an unknown kind "${r.kind}"`);
    }
  }
  if (!Array.isArray(s.records) || s.records.length === 0) fail("needs at least one record");
  const ids = new Set<string>();
  let last = -1;
  for (const r of s.records!) {
    if (!r.id || ids.has(r.id)) fail(`record id "${r.id}" is missing or repeated`);
    ids.add(r.id);
    if (!Number.isInteger(r.code) || !r.name || !r.setBy) fail(`record ${r.id} needs a code, name and setBy`);
    if (!["", "*", "**"].includes(r.mark)) fail(`record ${r.id} has a bad mark`);
    if (!r.source?.file || !Number.isInteger(r.source.line)) fail(`record ${r.id} needs a source file and line`);
    if (typeof r.arrivesAt !== "number" || r.arrivesAt <= last) fail(`record ${r.id} must arrive after the one before it`);
    last = r.arrivesAt;
    if (r.evidence?.guidance !== "FLYING" && r.evidence?.guidance !== "LOST") fail(`record ${r.id} needs evidence.guidance FLYING or LOST`);
    for (const c of CHECK_NAMES) if (!(c in (r.checks ?? {}))) fail(`record ${r.id} needs a "${c}" check (use null for not available)`);
    if (!r.radio) fail(`record ${r.id} needs radio text`);
  }
  for (const r of s.records!) {
    if (!s.rulebookCodes!.includes(r.code)) fail(`record ${r.id} uses code ${r.code}, which the rulebook does not define`);
  }
  return s as Shift;
}
