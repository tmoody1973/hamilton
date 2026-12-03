// The `hamilton add` and `hamilton status` commands. They talk to a running
// HAMILTON service over HTTP, the same way agents do, so the board has one
// writer and the live dashboard sees every change.
import type { AddResult, Board, Priority } from "hamilton";
import { PRIORITIES } from "hamilton";

export interface ClientEnv {
  url: string;
  token?: string;
  fetch: typeof fetch;
  now: () => number;
  /** Give up on a request after this long. Default 10 s. */
  timeoutMs?: number;
}

export interface CliOutput {
  code: number;
  out: string;
}

const PRIORITY_WORDS: Record<Priority, string> = { critical: "critical", normal: "normal", can_wait: "can wait" };

export const CLIENT_USAGE = [
  "Usage:",
  '  hamilton add "<title>" [--priority critical|normal|can_wait] [--id <id>]',
  "  hamilton status",
  "Environment:",
  "  HAMILTON_URL    default http://localhost:4141",
  "  HAMILTON_TOKEN  the write token, if the service has one (needed for add)",
].join("\n");

export interface AddArgs {
  title: string;
  priority: Priority;
  id: string;
}

/** Read `add` arguments. Returns a plain-English reason when they are wrong. */
export function parseAddArgs(args: string[], now: number): AddArgs | { error: string } {
  let title: string | undefined;
  let priority: Priority = "normal";
  let id: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === "--priority" || a === "-p") {
      const v = args[++i];
      if (!v || !PRIORITIES.includes(v as Priority)) return { error: `--priority must be one of: ${PRIORITIES.join(", ")}.` };
      priority = v as Priority;
    } else if (a === "--id") {
      const v = args[++i];
      if (!v || v.startsWith("--")) return { error: "--id needs a value." };
      id = v;
    } else if (a.startsWith("--")) {
      return { error: `Unknown option ${a}.` };
    } else if (title === undefined) {
      title = a;
    } else {
      return { error: 'Put the title in quotes: hamilton add "Fix the login bug".' };
    }
  }
  if (!title || title.trim() === "") return { error: "The task needs a title." };
  return { title, priority, id: id ?? `cli-${now.toString(36)}` };
}

/**
 * The write token may travel only where nobody can read it on the way:
 * an https address, or this machine.
 */
export function safeForToken(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.username || u.password) return false;
    if (u.protocol === "https:") return true;
    return u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  } catch {
    return false;
  }
}

/** The address for messages: scheme, host and port only, so a password in the URL is never printed. */
export function shownUrl(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "the HAMILTON_URL address (not a valid URL)";
  }
}

/** Headers for a write. Callers check `safeForToken` first. */
function writeHeaders(env: ClientEnv): Record<string, string> {
  const h: Record<string, string> = { "content-type": "application/json" };
  if (env.token) h.authorization = `Bearer ${env.token}`;
  return h;
}

async function reach<T>(env: ClientEnv, path: string, init?: RequestInit): Promise<{ status: number; body: T } | { down: string }> {
  try {
    const r = await env.fetch(`${env.url}${path}`, { ...init, signal: AbortSignal.timeout(env.timeoutMs ?? 10_000) });
    const text = await r.text();
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {
      // not JSON; keep the text
    }
    return { status: r.status, body: body as T };
  } catch (e) {
    const err = e as Error;
    // Node's own error text can repeat the full URL, password included, so strip any "user:pass@".
    const why =
      err.name === "TimeoutError" || err.name === "AbortError"
        ? "no answer in time"
        : err.message.replace(/\/\/[^/@\s]*@/g, "//");
    return { down: `Can't reach HAMILTON at ${shownUrl(env.url)} (${why}). Is it running? Start it with: pnpm hamilton serve` };
  }
}

export async function runAdd(args: string[], env: ClientEnv): Promise<CliOutput> {
  const parsed = parseAddArgs(args, env.now());
  if ("error" in parsed) return { code: 2, out: `${parsed.error}\n\n${CLIENT_USAGE}` };
  if (env.token && !safeForToken(env.url)) {
    return {
      code: 1,
      out: `Not sent: ${shownUrl(env.url)} is plain http to another machine, or the address holds a password, so the write token could leak. Use a plain https address.`,
    };
  }
  const r = await reach<AddResult>(env, "/tasks", {
    method: "POST",
    headers: writeHeaders(env),
    body: JSON.stringify(parsed),
  });
  if ("down" in r) return { code: 1, out: r.down };
  if (r.status === 401) {
    return { code: 1, out: "HAMILTON refused: this service needs the write token. Set HAMILTON_TOKEN and try again." };
  }
  const body = r.body;
  if (r.status !== 200 || typeof body !== "object" || body === null || !("ok" in body)) {
    return { code: 1, out: `HAMILTON answered ${r.status}: ${typeof body === "string" ? body : JSON.stringify(body)}` };
  }
  if (!body.ok) return { code: 1, out: `Not added: ${body.reason}` };
  const t = body.task;
  if (!t || typeof t !== "object" || typeof t.id !== "string") {
    return { code: 1, out: `${shownUrl(env.url)} said ok but sent no task back. Is that really HAMILTON?` };
  }
  const where =
    t.status === "running"
      ? `${t.owner} is on it now.`
      : t.reservedFor
        ? `Every agent is busy, so it goes to ${clean(t.reservedFor)} at its next check-in, and ${clean(t.reservedFor)}'s current task is paused with its progress saved.`
        : t.priority === "critical"
          ? "It goes first: the next agent to check in gets it."
        : "It is waiting in line.";
  return { code: 0, out: `Added task ${t.id} "${t.title}" as ${PRIORITY_WORDS[t.priority]}. ${where}` };
}

/**
 * Text from the board, safe for a terminal. Anyone who can add a task sets its title, so
 * control characters (including the escape codes that can rewrite a terminal) become spaces.
 */
export function clean(text: unknown): string {
  return String(text ?? "").replace(/[\u0000-\u001f\u007f-\u009f]/g, " ");
}

/** Does this reply look like HAMILTON's board? */
export function looksLikeBoard(b: unknown): b is Board {
  if (typeof b !== "object" || b === null) return false;
  const x = b as Record<string, unknown>;
  return Array.isArray(x.tasks) && Array.isArray(x.agents) && Array.isArray(x.alarms) && typeof x.capacity === "number";
}

/** The board in plain English, for a terminal. */
export function formatStatus(b: Board): string {
  const lines: string[] = [];
  const running = b.tasks.filter((t) => t.status === "running");
  const lineUp = b.tasks
    .filter((t) => t.status === "waiting" || t.status === "paused" || t.status === "held")
    .sort((x, y) => y.effectivePriority - x.effectivePriority || x.seq - y.seq);
  const done = b.tasks.filter((t) => t.status === "done").length;

  lines.push(`HAMILTON is ${b.mode === "on" ? "on" : "off (plain arrival order, no alarms)"}. ${running.length} of ${b.capacity} agents working.`);
  lines.push("");
  lines.push("Working now:");
  if (running.length === 0) lines.push("  nobody");
  for (const t of running) {
    const step = t.savePoint ? `, last saved: ${clean(t.savePoint.stepName)}` : "";
    lines.push(`  ${clean(t.owner)}: ${clean(t.id)} "${clean(t.title)}" (${clean(PRIORITY_WORDS[t.priority])}${step})`);
  }
  lines.push("");
  lines.push("Next in line:");
  if (lineUp.length === 0) lines.push("  nothing waiting");
  for (const t of lineUp) {
    const note =
      t.status === "paused"
        ? `paused, resumes from "${clean(t.savePoint?.stepName ?? "the start")}"`
        : t.status === "held"
          ? `held after ${clean(t.lastOwner ?? "its agent")} went silent, progress saved`
          : t.reservedFor
            ? `waiting, goes to ${clean(t.reservedFor)} at its next check-in`
            : "waiting";
    lines.push(`  ${clean(t.id)} "${clean(t.title)}" (${clean(PRIORITY_WORDS[t.priority])}, ${note})`);
  }
  lines.push("");
  lines.push(`Done: ${done}.`);
  const recent = b.alarms.slice(-3);
  if (recent.length > 0) {
    lines.push("");
    lines.push("Latest alarms:");
    for (const a of recent) lines.push(`  ${clean(a.display)}: ${clean(a.sentence)}`);
  }
  return lines.join("\n");
}

export async function runStatus(env: ClientEnv): Promise<CliOutput> {
  // Reading the board is open, so the token is never sent here.
  const r = await reach<Board>(env, "/board", { headers: { accept: "application/json" } });
  if ("down" in r) return { code: 1, out: r.down };
  if (r.status !== 200) return { code: 1, out: `HAMILTON answered ${r.status} for the board.` };
  if (!looksLikeBoard(r.body)) {
    return { code: 1, out: `${shownUrl(env.url)} answered, but that doesn't look like HAMILTON's board.` };
  }
  return { code: 0, out: formatStatus(r.body) };
}

export async function runClient(cmd: string, args: string[], env: ClientEnv): Promise<CliOutput> {
  if (cmd === "add") return runAdd(args, env);
  if (cmd === "status") return runStatus(env);
  return { code: 2, out: CLIENT_USAGE };
}
