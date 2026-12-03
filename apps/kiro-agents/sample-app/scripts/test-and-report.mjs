#!/usr/bin/env node
// Kiro runs this when a source or test file is saved (hook: .kiro/hooks/file-failing-tests.json).
// It runs the tests. If any fail, it files ONE critical task on HAMILTON with `hamilton add`,
// so the next agent to check in drops its routine work and fixes the tests.
// The task id comes from the names of the failing tests, so saving again while the same
// tests fail does not file a second task (HAMILTON refuses a repeat id).
// It never blocks the save: if HAMILTON is down it says so and exits 0.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { authHeaders, BASE, tryFetch } from "./hamilton-common.mjs";

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const run = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "test/"], { cwd: appDir, encoding: "utf8" });
if (run.status === 0) {
  console.log("Tests pass. Nothing to file.");
  process.exit(0);
}

/** Failing test names from TAP output: lines like "not ok 3 - rejects an empty password". */
function failingTests(tap) {
  const names = [];
  for (const line of tap.split("\n")) {
    const m = /^\s*not ok \d+ - (.+?)\s*(#.*)?$/.exec(line);
    if (m && !/^test\//.test(m[1])) names.push(m[1]); // skip the per-file summary lines
  }
  return [...new Set(names)];
}

const failed = failingTests(run.stdout);
const shown = failed.length > 0 ? failed.slice(0, 2).join("; ") : "the test run";
const title = `Fix failing tests: ${shown}${failed.length > 2 ? ` and ${failed.length - 2} more` : ""}`.slice(0, 200);
// If no test names could be read (a file failed to load, say), use a fixed id: raw TAP output
// holds durations that change every run, and hashing it would file a new task on every save.
const idSource = failed.length > 0 ? [...failed].sort().join("\n") : "unparsed-test-failure";
const id = `fix-tests-${createHash("sha256").update(idSource).digest("hex").slice(0, 8)}`;

// Use the hamilton CLI when this app sits inside the HAMILTON repo; otherwise talk HTTP directly.
const repo = resolve(appDir, "..", "..", "..");
if (existsSync(join(repo, "packages", "hamilton-mcp", "src", "cli.ts"))) {
  const cli = spawnSync("pnpm", ["-s", "hamilton", "add", title, "--priority", "critical", "--id", id], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, HAMILTON_URL: BASE },
  });
  // If pnpm couldn't start (not installed, or pnpm.cmd on Windows), fall through to plain HTTP below.
  if (!cli.error && cli.status !== null) {
    const said = `${cli.stdout ?? ""}${cli.stderr ?? ""}`.replace(/^>.*\n/gm, "").replace(/.*ELIFECYCLE.*\n?/g, "").trim();
    console.log(said.includes("already on the board") ? `Already filed as ${id}. HAMILTON has it.` : said);
    process.exit(0);
  }
}

// The write token may travel only over https or to this machine (same rule as the CLI).
let tokenSafe = false;
try {
  const u = new URL(BASE);
  tokenSafe = u.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
} catch {
  console.log(`Tests fail, but HAMILTON_URL "${BASE}" isn't a valid address. Nothing filed.`);
  process.exit(0);
}
if (process.env.HAMILTON_TOKEN?.trim() && !tokenSafe) {
  console.log(`Tests fail, but ${BASE} is plain http to another machine, so the token isn't sent. Nothing filed. Use an https address.`);
  process.exit(0);
}

const res = await tryFetch(`${BASE}/tasks`, {
  method: "POST",
  headers: { "content-type": "application/json", ...authHeaders() },
  body: JSON.stringify({ id, title, priority: "critical" }),
});
if (!res) {
  console.log(`Tests fail, but HAMILTON isn't reachable at ${BASE}. Nothing filed.`);
  process.exit(0);
}
const body = await res.json().catch(() => ({}));
if (body.ok) console.log(`Filed critical task ${id}: "${title}".`);
else console.log(body.reason?.includes("already on the board") ? `Already filed as ${id}. HAMILTON has it.` : `Not filed: ${body.reason ?? res.status}`);
