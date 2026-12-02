#!/usr/bin/env node
// Throwaway spike (Test 1). Logs everything Kiro sends it, then prints the message HAMILTON
// would send. Used to find out whether hook output reaches the agent.
// Usage: node scripts/interrupt.mjs <label> [--stop]
import { appendFileSync, mkdirSync } from "node:fs";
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
  // On a Stop hook, exit 1 keeps the agent working, with stderr as the reason.
  // Only fire once per session so the agent can actually finish.
  console.error(message);
  process.exit(process.env.INTERRUPT_ONCE_DONE ? 0 : 1);
}
console.log(message);
