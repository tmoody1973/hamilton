#!/usr/bin/env node
// Runs from the git post-commit hook. If the commit message has a line "step: <name>",
// it tells HAMILTON, so save points do not depend on the agent remembering.
// The task comes from a line "task: <id>" in the message, or from HAMILTON_TASK, or from the file .hamilton-task.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { agentName, authHeaders, BASE, tryFetch } from "./hamilton-common.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const commit = git("rev-parse", "HEAD");
const message = git("log", "-1", "--format=%B");
const line = (key) => message.match(new RegExp(`^${key}:\\s*(.+)$`, "im"))?.[1]?.trim();

const step = line("step");
if (!step) process.exit(0); // an ordinary commit, nothing to record

const root = git("rev-parse", "--show-toplevel");
const agent = agentName(root);
const task =
  line("task") ??
  process.env.HAMILTON_TASK?.trim() ??
  (existsSync(`${root}/.hamilton-task`) ? readFileSync(`${root}/.hamilton-task`, "utf8").trim() : undefined);

if (!agent || !task) {
  console.error("HAMILTON: no agent name or task id, so no save point was recorded.");
  process.exit(0);
}
const res = await tryFetch(`${BASE}/save-point`, {
  method: "POST",
  headers: { "content-type": "application/json", ...authHeaders() },
  body: JSON.stringify({ agent, task, step, commit }),
});
if (!res) console.error("HAMILTON is not reachable, so no save point was recorded.");
else if (res.status === 401) console.error("HAMILTON needs a write token. Set HAMILTON_TOKEN, so no save point was recorded.");
else if (!res.ok) console.error(`HAMILTON did not record the save point: ${(await res.text()).slice(0, 200)}`);
else console.log(`HAMILTON: saved "${step}" for task ${task}.`);
