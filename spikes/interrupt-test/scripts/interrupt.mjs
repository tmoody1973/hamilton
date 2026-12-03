#!/usr/bin/env node
// Throwaway spike (Test 1). Logs everything Kiro sends it, then prints the message HAMILTON
// would send. Used to find out whether hook output reaches the agent.
// Usage: node scripts/interrupt.mjs <label> [--stop]
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const label = process.argv[2] ?? "unlabeled";
const stop = process.argv.includes("--stop");

const chunks = [];
if (!process.stdin.isTTY) for await (const c of process.stdin) chunks.push(c);
const stdin = Buffer.concat(chunks).toString("utf8");

mkdirSync(join(here, ".."), { recursive: true });
appendFileSync(
  join(here, "..", "interrupt-log.txt"),
  `${new Date().toISOString()} [${label}] stdin=${stdin.slice(0, 600).replace(/\s+/g, " ")}\n`,
);

const message = "HAMILTON says: save your work and switch to Task 13.";
if (stop) {
  // Stop hook, per kiro.dev/docs/hooks/types#agent-stop (and Kiro Crew's turn_spec_hooks): exit 0 and print
  // {"decision":"block","reason":...} to ask for one more turn with the reason as the next message.
  // Fire once per test run (marker file), so the agent can then finish.
  const marker = join(here, "..", ".stop-fired");
  if (existsSync(marker)) process.exit(0);
  writeFileSync(marker, "1");
  console.log(JSON.stringify({ decision: "block", reason: message }));
  process.exit(0);
}
console.log(message);
