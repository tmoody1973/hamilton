#!/usr/bin/env node
// The interrupt line. Kiro runs this after each tool call (PostToolUse) and, as a second
// route, when the agent tries to stop (Stop, with --stop).
// It asks HAMILTON "anything urgent for me?" and prints the answer, which Kiro hands to the agent.
// It never fails the agent's work: if HAMILTON is down or the agent is unknown, it prints nothing.
import { agentName, authHeaders, BASE, readStdin, tryFetch } from "./hamilton-common.mjs";

const stopMode = process.argv.includes("--stop");
const event = await readStdin();
const agent = agentName(typeof event.cwd === "string" ? event.cwd : process.cwd());
if (!agent) process.exit(0);

const res = await tryFetch(`${BASE}/urgent?agent=${encodeURIComponent(agent)}`, { headers: authHeaders() });
if (!res || !res.ok) process.exit(0);
const answer = (await res.text()).trim();
if (!answer) process.exit(0);

if (stopMode) {
  // Exit 1 on a Stop hook keeps the agent working, with this text as the reason.
  console.error(`HAMILTON says: ${answer}.`);
  process.exit(1);
}
console.log(`HAMILTON says: ${answer}.`);
