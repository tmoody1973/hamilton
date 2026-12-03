#!/usr/bin/env node
// Kiro runs this when a source or test file is saved (hook: .kiro/hooks/file-failing-tests.json).
// It runs the tests. If any fail, it files ONE critical task on HAMILTON with `hamilton add`,
// so the next agent to check in drops its routine work and fixes the tests.
// One open "fix the tests" task at a time: while one is open, saving again (even after fixing
// some of the tests) files nothing. Once it is done and tests fail again, it files the next one.
// It never blocks the save: when anything goes wrong it says so and exits 0.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { authHeaders, BASE } from "./hamilton-common.mjs";

/**
 * fetch and read the JSON body, all under one time limit (headers and body).
 * Never throws: returns null when the service is down, stalls or sends no JSON.
 */
async function fetchJson(url, init = {}, ms = 3000) {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
    const body = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, body };
  } catch {
    return null;
  }
}

/**
 * A test name made safe for a task title. Anyone who can edit a test controls its name, and
 * agents read task titles, so: no control characters or line breaks, short, and quoted.
 */
function safeName(name) {
  const clean = name.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").replace(/\s+/g, " ").replace(/"/g, "'").trim();
  return `"${clean.length > 60 ? `${clean.slice(0, 57)}...` : clean}"`;
}

// Never block a save: any surprise prints one line and exits 0.
const bail = (e) => {
  console.log(`HAMILTON hook stopped early (${e?.message ?? e}). Nothing filed.`);
  process.exit(0);
};
process.on("uncaughtException", bail);
process.on("unhandledRejection", bail);

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The address for messages: scheme, host and port only, so a password in the URL is never printed. */
function shown(url) {
  try {
    return new URL(url).origin;
  } catch {
    return "the HAMILTON_URL address (not a valid URL)";
  }
}
const where = shown(BASE);

const run = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "test/"], {
  cwd: appDir,
  encoding: "utf8",
  timeout: 25_000,
  maxBuffer: 16 * 1024 * 1024,
  // The code under test runs on every save, so it never sees HAMILTON's settings or write token.
  env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("HAMILTON_"))),
});
// The test runner itself failed (couldn't start, timed out, too much output, killed).
// That is not a failing test, so nothing is filed.
if (run.error || run.status === null) {
  console.log(`Could not run the tests (${run.error?.message ?? `stopped by ${run.signal}`}). Nothing filed.`);
  process.exit(0);
}
if (run.status === 0) {
  console.log("Tests pass. Nothing to file.");
  process.exit(0);
}

/**
 * Failing test names from TAP output (lines like "not ok 3 - rejects an empty password").
 * Only real tests count. In Node's TAP output a suite's line comes right after its children,
 * which are indented deeper, so a line whose previous result line is deeper is a suite.
 * File-level lines (names ending in .js or .mjs) are skipped too.
 */
function failingTests(tap) {
  const names = [];
  let prevIndent = -1;
  for (const line of tap.split("\n")) {
    const m = /^(\s*)(not ok|ok) \d+ - (.+?)\s*(#.*)?$/.exec(line);
    if (!m) continue;
    const indent = m[1].length;
    const isSuite = prevIndent > indent;
    prevIndent = indent;
    if (m[2] === "not ok" && !isSuite && !/\.m?js$/.test(m[3])) names.push(m[3]);
  }
  return [...new Set(names)];
}

const failed = failingTests(run.stdout ?? "");
const count = failed.length > 0 ? `${failed.length} failing` : "the test run failed";
const names = failed.slice(0, 2).map(safeName).join("; ");
const title = `Fix failing tests (${count})${names ? `: ${names}` : ""}${failed.length > 2 ? ` and ${failed.length - 2} more` : ""}`.slice(0, 200);

// Look at the board (reading is open, so no token). An open fix-tests task means it is already
// filed, even if the set of failing tests has changed since. Only finished ones: file the next.
const baseId = "fix-tests";
let id = baseId;
const board = await fetchJson(`${BASE}/board`, { headers: { accept: "application/json" } });
// Without the board we can't tell an open task from a finished one, so don't guess.
if (!board?.ok || !Array.isArray(board.body?.tasks)) {
  console.log(`Tests fail, but HAMILTON's board couldn't be read at ${where}. Nothing filed.`);
  process.exit(0);
}
{
  const ours = board.body.tasks.filter((t) => typeof t?.id === "string" && (t.id === baseId || /^fix-tests-\d+$/.test(t.id)));
  const open = ours.find((t) => t.status !== "done");
  if (open) {
    console.log(`Already filed as ${open.id}. HAMILTON has it.`);
    process.exit(0);
  }
  if (ours.length > 0) id = `${baseId}-${ours.length + 1}`;
}

// Use the hamilton CLI when this app sits inside the HAMILTON repo; otherwise talk HTTP directly.
const repo = resolve(appDir, "..", "..", "..");
if (existsSync(join(repo, "packages", "hamilton-mcp", "src", "cli.ts"))) {
  const cli = spawnSync("pnpm", ["-s", "hamilton", "add", title, "--priority", "critical", "--id", id], {
    cwd: repo,
    encoding: "utf8",
    timeout: 20_000,
    env: { ...process.env, HAMILTON_URL: BASE },
  });
  // Use the CLI's answer only if it is one of HAMILTON's own answers. If pnpm couldn't start
  // (not installed, pnpm.cmd on Windows) or the CLI itself broke (deps missing), fall through
  // to plain HTTP below.
  const said = `${cli.stdout ?? ""}${cli.stderr ?? ""}`.replace(/^>.*\n/gm, "").replace(/.*ELIFECYCLE.*\n?/g, "").trim();
  const hamiltonAnswered = /^(Added task|Not added:|Not sent:|HAMILTON refused|Can't reach HAMILTON)/m.test(said);
  if (!cli.error && hamiltonAnswered) {
    console.log(said);
    process.exit(0);
  }
}

// The write token may travel only over plain https or to this machine (same rule as the CLI).
let tokenSafe = false;
try {
  const u = new URL(BASE);
  tokenSafe =
    !u.username && !u.password && (u.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname));
} catch {
  console.log(`Tests fail, but ${where} can't be used. Nothing filed.`);
  process.exit(0);
}
if (process.env.HAMILTON_TOKEN?.trim() && !tokenSafe) {
  console.log(
    `Tests fail, but ${where} is plain http to another machine, or the address holds a password, so the token isn't sent. Nothing filed. Use a plain https address.`,
  );
  process.exit(0);
}
const res = await fetchJson(`${BASE}/tasks`, {
  method: "POST",
  headers: { "content-type": "application/json", ...authHeaders() },
  body: JSON.stringify({ id, title, priority: "critical" }),
});
if (!res) {
  console.log(`Tests fail, but HAMILTON isn't reachable at ${where}. Nothing filed.`);
  process.exit(0);
}
const body = res.body ?? {};
if (body.ok) console.log(`Filed critical task ${id}: "${title}".`);
else console.log(`Not filed: ${body.reason ?? res.status}`);
