// Checks a shift file's 1969 citations against reference/apollo-11. Used by the hook and the tests.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fiveDigits } from "../desk/alarms.js";
import type { Shift } from "../desk/types.js";

export interface CitationProblem {
  record: string;
  message: string;
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toUpperCase();

interface ListEntry {
  code: string;
  mark: "" | "*" | "**" | "P";
  names: string[];
  setBy: string;
}

/** Read one entry of the 1969 alarm list ("ALARM CODES FOR LUMINARY"). Returns null if the line is not an entry. */
export function parseListLine(lines: string[], lineNo: number): ListEntry | null {
  const line = lines[lineNo - 1];
  if (line === undefined) return null;
  const m = line.match(/^#\s*(\d{5})(.*)$/);
  if (!m) return null;
  const parts = m[2]!.split(/\t+/).map((p) => p.trim()).filter(Boolean);
  let mark: ListEntry["mark"] = "";
  if (parts[0] === "*" || parts[0] === "**" || parts[0] === "P") mark = parts.shift() as ListEntry["mark"];
  const name = parts[0] ?? "";
  const setBy = parts[1] ?? "";
  const names = [norm(name)];
  // A name can continue on the next line (1107 and 1204).
  const next = lines[lineNo];
  if (next && /^#/.test(next) && !/^#\s*\d{5}/.test(next)) {
    const cont = next.replace(/^#/, "").split(/\t+/).map((p) => p.trim()).filter(Boolean)[0];
    if (cont) names.push(norm(`${name} ${cont}`));
  }
  return { code: m[1]!, mark, names, setBy: norm(setBy) };
}

export function checkShift(shift: Shift, repoRoot: string): CitationProblem[] {
  const problems: CitationProblem[] = [];
  const ref = join(repoRoot, "reference", "apollo-11");
  const add = (record: string, message: string) => problems.push({ record, message });

  if (!existsSync(join(ref, "Luminary099"))) {
    add("(shift)", "reference/apollo-11 is not checked out. Run: git submodule update --init");
    return problems;
  }
  try {
    const head = execFileSync("git", ["-C", ref, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    if (!head.startsWith(shift.apolloCommit)) add("(shift)", `apolloCommit ${shift.apolloCommit} does not match reference/apollo-11 (${head.slice(0, 7)})`);
  } catch {
    add("(shift)", "could not read the commit of reference/apollo-11");
  }

  const cache = new Map<string, string[]>();
  for (const r of shift.records) {
    const file = join(ref, "Luminary099", r.source.file);
    if (!existsSync(file)) {
      add(r.id, `${r.source.file} does not exist in reference/apollo-11/Luminary099`);
      continue;
    }
    if (!cache.has(file)) cache.set(file, readFileSync(file, "utf8").split("\n"));
    const entry = parseListLine(cache.get(file)!, r.source.line);
    if (!entry) {
      add(r.id, `${r.source.file}:${r.source.line} is not an alarm list entry`);
      continue;
    }
    if (entry.code !== fiveDigits(r.code)) add(r.id, `${r.source.file}:${r.source.line} is code ${entry.code}, not ${fiveDigits(r.code)}`);
    if (!entry.names.includes(norm(r.name))) add(r.id, `name "${r.name}" does not match the 1969 list ("${entry.names[entry.names.length - 1]}")`);
    if (entry.setBy !== norm(r.setBy)) add(r.id, `set by "${r.setBy}" does not match the 1969 list ("${entry.setBy}")`);
    const mark = entry.mark === "P" ? "" : entry.mark;
    if (mark !== r.mark) add(r.id, `source mark "${r.mark}" does not match the 1969 list ("${mark}")`);
  }
  return problems;
}
