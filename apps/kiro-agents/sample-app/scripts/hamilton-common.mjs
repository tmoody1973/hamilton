// Shared helpers for the HAMILTON hook scripts. Plain Node, no dependencies.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const BASE = (process.env.HAMILTON_URL ?? "http://127.0.0.1:4141").replace(/\/+$/, "");

/**
 * Headers for talking to HAMILTON. If the service needs a write token (a hosted one does),
 * set HAMILTON_TOKEN in the environment. It is sent only as an Authorization header, never printed.
 */
export function authHeaders() {
  const t = process.env.HAMILTON_TOKEN?.trim();
  return t ? { authorization: `Bearer ${t}` } : {};
}

/** Read the JSON Kiro sends on stdin. Returns {} if there is none or it is not JSON. */
export async function readStdin() {
  if (process.stdin.isTTY) return {};
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    return {};
  }
}

/**
 * Who is this agent? The HAMILTON_AGENT environment variable wins, then the file
 * `.hamilton-agent` in the working folder or any parent folder. Returns null if unknown.
 */
export function agentName(cwd = process.cwd()) {
  const fromEnv = process.env.HAMILTON_AGENT?.trim();
  if (fromEnv) return fromEnv;
  let dir = cwd;
  for (let i = 0; i < 6; i++) {
    const f = join(dir, ".hamilton-agent");
    if (existsSync(f)) return readFileSync(f, "utf8").trim() || null;
    const up = join(dir, "..");
    if (up === dir) break;
    dir = up;
  }
  return null;
}

/** fetch with a hard timeout. Never throws: returns null on any failure. */
export async function tryFetch(url, init = {}, ms = 3000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
