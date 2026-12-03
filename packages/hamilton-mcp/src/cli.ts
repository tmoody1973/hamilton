import { Hamilton } from "hamilton";
import { simsupRoutes } from "simsup";
import { CLIENT_USAGE, runClient } from "./client.js";
import { IdleReset } from "./idle-reset.js";
import { startService } from "./service.js";

// No command means serve, so a bare `pnpm hamilton` still starts the service.
const [cmd = "serve", ...rest] = process.argv.slice(2);
if (cmd === "add" || cmd === "status") {
  let result;
  try {
    result = await runClient(cmd, rest, {
      url: (process.env.HAMILTON_URL ?? "http://localhost:4141").replace(/\/+$/, ""),
      ...(process.env.HAMILTON_TOKEN?.trim() ? { token: process.env.HAMILTON_TOKEN.trim() } : {}),
      fetch,
      now: Date.now,
    });
  } catch (e) {
    result = { code: 1, out: `Something went wrong talking to HAMILTON: ${(e as Error).message.replace(/\/\/[^/@\s]*@/g, "//")}` };
  }
  (result.code === 0 ? console.log : console.error)(result.out);
  process.exit(result.code);
}
if (cmd !== "serve") {
  console.error("Usage: pnpm hamilton serve");
  console.error(CLIENT_USAGE.replace("Usage:\n", "       ").replace("Environment:", "Client environment:"));
  console.error("");
  console.error("Environment:");
  console.error("  PORT                           default 4141");
  console.error("  HAMILTON_HOST                  default 127.0.0.1 (use 0.0.0.0 inside a container; needs the write token)");
  console.error("  HAMILTON_DB                    default hamilton.db");
  console.error("  HAMILTON_CAPACITY              default 3 agents working at once");
  console.error("  HAMILTON_WRITE_TOKEN           at least 16 characters; every route that changes the board needs it");
  console.error("  HAMILTON_RESET_AFTER_IDLE_MIN  clear the board after this many idle minutes (default off)");
  process.exit(1);
}

const num = (name: string, fallback: number): number => {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) {
    console.error(`${name} must be a number of 0 or more, not "${raw}".`);
    process.exit(1);
  }
  return n;
};

const host = process.env.HAMILTON_HOST ?? "127.0.0.1";
const h = new Hamilton({ path: process.env.HAMILTON_DB ?? "hamilton.db", capacity: num("HAMILTON_CAPACITY", 3) });

let svc;
try {
  svc = await startService({
    hamilton: h,
    port: num("PORT", 4141),
    host,
    ...(process.env.HAMILTON_WRITE_TOKEN ? { writeToken: process.env.HAMILTON_WRITE_TOKEN } : {}),
    extraRoutes: simsupRoutes(h, Date.now),
  });
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

const idleMin = num("HAMILTON_RESET_AFTER_IDLE_MIN", 0);
const reset = idleMin > 0 ? new IdleReset(h, { idleMs: idleMin * 60_000, now: Date.now }) : null;

console.log(`HAMILTON is running on ${host}. MCP: ${svc.url}/mcp   Board: ${svc.url}/board   Events: ${svc.url}/events`);
console.log(process.env.HAMILTON_WRITE_TOKEN ? "Writes need the write token. Reading the board is open." : "No write token set: fine on this machine only.");
if (reset) console.log(`The board clears itself after ${idleMin} idle minutes.`);

const stop = async () => {
  reset?.stop();
  await svc.close();
  h.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
