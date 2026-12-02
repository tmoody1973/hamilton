import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PRIORITIES } from "hamilton";
import { ATTACK_TYPES, type Attack, type Scenario } from "./types.js";

export function parseScenario(raw: unknown, file = "scenario"): Scenario {
  const fail = (m: string): never => {
    throw new Error(`${file}: ${m}`);
  };
  const s = raw as Partial<Scenario> | null;
  if (!s || typeof s !== "object") return fail("not an object");
  if (typeof s.name !== "string" || !s.name) fail("needs a name");
  if (typeof s.description !== "string") fail("needs a description");
  if (!Number.isInteger(s.capacity) || (s.capacity as number) < 1) fail("capacity must be a whole number of at least 1");
  if (!Array.isArray(s.agents) || s.agents.length === 0) fail("needs at least one agent");
  if (!Array.isArray(s.tasks)) fail("needs a tasks list");
  for (const t of s.tasks!) {
    if (!t.id || !t.title || !PRIORITIES.includes(t.priority) || !Number.isInteger(t.steps) || t.steps < 0) {
      fail(`bad task ${JSON.stringify(t)}`);
    }
  }
  if (!Array.isArray(s.attacks)) fail("needs an attacks list");
  for (const a of s.attacks!) {
    if (!ATTACK_TYPES.includes(a.type) || !Number.isInteger(a.at) || a.at < 0) fail(`bad attack ${JSON.stringify(a)}`);
  }
  return { ...(s as Scenario), expect: s.expect ?? {} };
}

export function loadScenarios(dir: string): Scenario[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => parseScenario(JSON.parse(readFileSync(join(dir, f), "utf8")), f));
}

/** Turn the all_at_once macro into the attacks it stands for. */
export function expandAttacks(s: Scenario): Attack[] {
  const out: Attack[] = [];
  for (const a of s.attacks) {
    if (a.type !== "all_at_once") {
      out.push(a);
      continue;
    }
    out.push(
      { type: "flood", at: a.at, count: 10, priority: "can_wait", steps: 2, idPrefix: "all-flood" },
      { type: "urgent", at: a.at, id: "all-urgent", title: "Urgent fix arrives with everything else", steps: 2 },
      { type: "crash", agent: s.agents[0]!, at: a.at + 1, downTicks: 15, when: "after_save" },
      { type: "bad_data", at: a.at },
      { type: "bad_save", at: a.at + 3 },
      { type: "rate_limit", at: a.at + 2, agent: s.agents[s.agents.length - 1]! },
      { type: "kill_hamilton", at: a.at + 4 },
    );
  }
  return out;
}
