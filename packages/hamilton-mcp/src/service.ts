// One shared HAMILTON service. Every agent connects to the same URL, so there is one board.
// This file is where real time is read; the engine only ever receives it as an argument.
import { createHash, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { ALARM_REFERENCE, type BoardEvent, type Hamilton } from "hamilton";
import { registerTools } from "./tools.js";

export interface ServiceOptions {
  hamilton: Hamilton;
  /** Default 4141. Use 0 for a free port. */
  port?: number;
  /** Default 127.0.0.1: the board is not exposed to the network. */
  host?: string;
  now?: () => number;
  /** How often to look for silent agents. Default 15000. Use 0 to turn off. */
  sweepEveryMs?: number;
  /**
   * When set, every route that changes the board (all of /mcp, /urgent, /save-point, /tasks, /mode,
   * /capacity and the SimSup routes) needs `Authorization: Bearer <token>`. Reading the board
   * (/health, /board, /events, /alarm-reference) stays open. At least 16 characters.
   */
  writeToken?: string;
  /** How many dashboards may follow /events at once. Default 100. */
  maxStreams?: number;
  /** Extra routes (SimSup). Return true if handled. */
  extraRoutes?: (req: IncomingMessage, res: ServerResponse, url: URL, body: () => Promise<unknown>) => Promise<boolean> | boolean;
}

export interface RunningService {
  url: string;
  port: number;
  server: Server;
  close(): Promise<void>;
}

const MAX_BODY = 1_000_000;
const LOOPBACK = new Set(["127.0.0.1", "localhost", "::1"]);
/** Routes anyone may read. Everything else counts as a write. */
const PUBLIC_READS = new Set(["/health", "/board", "/events", "/alarm-reference"]);

/** Compare two secrets without leaking where they differ. */
function sameSecret(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function slug(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "step";
}

function send(res: ServerResponse, status: number, body: unknown, type = "application/json"): void {
  res.writeHead(status, { "content-type": type, "access-control-allow-origin": "*" });
  res.end(type === "application/json" ? JSON.stringify(body) : String(body));
}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve(undefined);
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Body is not valid JSON"));
      }
    });
    req.on("error", reject);
  });
}

export async function startService(opts: ServiceOptions): Promise<RunningService> {
  const h = opts.hamilton;
  const host = opts.host ?? "127.0.0.1";
  const token = opts.writeToken;
  if (token !== undefined && token.length < 16) throw new Error("The write token must be at least 16 characters.");
  // The board has no other login. Never expose it beyond this machine without a token.
  if (!LOOPBACK.has(host) && !token) {
    throw new Error(`Refusing to listen on ${host} without a write token. Set HAMILTON_WRITE_TOKEN, or listen on 127.0.0.1.`);
  }
  const maxStreams = opts.maxStreams ?? 100;
  const now = opts.now ?? Date.now;
  const clients = new Set<ServerResponse>();

  const unsubscribe = h.subscribe((e: BoardEvent) => {
    const payload = e.type === "board" ? { type: "board", board: h.getBoard(now()) } : e;
    const line = `data: ${JSON.stringify(payload)}\n\n`;
    for (const c of clients) c.write(line);
  });

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    // Kiro Crew's app proxy sends /apps/hamilton/api/<path> to the backend as /api/<path>.
    // The open reads answer there too, so the job board page inside Crew can read the board. Writes do not.
    if (req.method === "GET" && url.pathname.startsWith("/api/") && PUBLIC_READS.has(url.pathname.slice(4))) url.pathname = url.pathname.slice(4);
    try {
      if (req.method === "OPTIONS") {
        res.writeHead(204, {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET,POST,OPTIONS",
          "access-control-allow-headers": "content-type,authorization,mcp-session-id,mcp-protocol-version,accept",
        });
        return void res.end();
      }

      // Reads are open. Writes need the token when one is set.
      if (token && !(req.method === "GET" && PUBLIC_READS.has(url.pathname))) {
        const given = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1] ?? "";
        if (!given || !sameSecret(given, token)) {
          res.writeHead(401, { "content-type": "application/json", "www-authenticate": "Bearer", "access-control-allow-origin": "*" });
          return void res.end(JSON.stringify({ ok: false, reason: "This changes the board, so it needs a write token. Reading the board is open." }));
        }
      }

      if (url.pathname === "/mcp") {
        // Stateless: a fresh transport per request, all sharing the one engine.
        const mcp = new McpServer({ name: "hamilton", version: "0.1.0" });
        registerTools(mcp, h, now);
        const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
        res.on("close", () => {
          void transport.close();
          void mcp.close();
        });
        await mcp.connect(transport);
        const body = req.method === "POST" ? await readBody(req) : undefined;
        await transport.handleRequest(req, res, body);
        return;
      }

      if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { ok: true });
      if (req.method === "GET" && url.pathname === "/board") return send(res, 200, h.getBoard(now()));
      if (req.method === "GET" && url.pathname === "/alarm-reference") return send(res, 200, ALARM_REFERENCE);

      if (req.method === "GET" && url.pathname === "/events") {
        if (clients.size >= maxStreams) return send(res, 503, { ok: false, reason: "Too many dashboards are watching. Try again in a moment." });
        res.writeHead(200, {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive",
          "access-control-allow-origin": "*",
        });
        res.write(`data: ${JSON.stringify({ type: "board", board: h.getBoard(now()) })}\n\n`);
        clients.add(res);
        req.on("close", () => clients.delete(res));
        return;
      }

      // The interrupt line: nothing, or a switch instruction.
      if (req.method === "GET" && url.pathname === "/urgent") {
        const agent = url.searchParams.get("agent");
        if (!agent) return send(res, 400, "Missing ?agent=<name>", "text/plain");
        return send(res, 200, h.urgent(agent, now()) ?? "", "text/plain");
      }

      // Automatic save points from a git post-commit hook.
      if (req.method === "POST" && url.pathname === "/save-point") {
        const b = (await readBody(req)) as Record<string, unknown> | undefined;
        const agent = str(b?.agent), task = str(b?.task), step = str(b?.step);
        if (!agent || !task || !step) return send(res, 400, { ok: false, reason: "Need agent, task and step." });
        const r = h.saveProgress(agent, task, { stepId: slug(step), stepName: step, commit: str(b?.commit) || null }, now());
        return send(res, r.ok ? 200 : 409, r);
      }

      if (req.method === "POST" && url.pathname === "/tasks") {
        const b = await readBody(req);
        const list = Array.isArray(b) ? b : [b];
        const results = list.map((t) => h.addTask(t as never, now()));
        return send(res, 200, Array.isArray(b) ? results : results[0]);
      }
      if (req.method === "POST" && url.pathname === "/mode") {
        const b = (await readBody(req)) as { mode?: string } | undefined;
        if (b?.mode !== "on" && b?.mode !== "off") return send(res, 400, { ok: false, reason: "mode must be on or off" });
        h.setMode(b.mode, now());
        return send(res, 200, { ok: true, mode: b.mode });
      }
      // Clear the board for a fresh demo take. A write: needs the token when one is set.
      if (req.method === "POST" && url.pathname === "/reset") {
        h.reset(now());
        return send(res, 200, { ok: true });
      }
      if (req.method === "POST" && url.pathname === "/capacity") {
        const b = (await readBody(req)) as { capacity?: number } | undefined;
        try {
          h.setCapacity(Number(b?.capacity));
        } catch (e) {
          return send(res, 400, { ok: false, reason: (e as Error).message });
        }
        return send(res, 200, { ok: true, capacity: h.capacity });
      }

      if (opts.extraRoutes && (await opts.extraRoutes(req, res, url, () => readBody(req)))) return;

      send(res, 404, { ok: false, reason: `No route for ${req.method} ${url.pathname}` });
    } catch (err) {
      if (!res.headersSent) send(res, 400, { ok: false, reason: (err as Error).message });
      else res.end();
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(opts.port ?? 4141, host, resolve);
  });
  const port = (server.address() as AddressInfo).port;

  const every = opts.sweepEveryMs ?? 15_000;
  const timer = every > 0 ? setInterval(() => h.sweep(now()), every) : null;
  timer?.unref();

  return {
    url: `http://${host}:${port}`,
    port,
    server,
    close: () =>
      new Promise<void>((resolve) => {
        if (timer) clearInterval(timer);
        unsubscribe();
        for (const c of clients) c.end();
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}
