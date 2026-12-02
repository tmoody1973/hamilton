import { Hamilton } from "hamilton";
import { simsupRoutes } from "simsup";
import { startService } from "./service.js";

const [cmd] = process.argv.slice(2);
if (cmd !== "serve") {
  console.error("Usage: pnpm hamilton serve   (env: PORT=4141, HAMILTON_DB=hamilton.db, HAMILTON_CAPACITY=3)");
  process.exit(1);
}
const h = new Hamilton({
  path: process.env.HAMILTON_DB ?? "hamilton.db",
  capacity: Number(process.env.HAMILTON_CAPACITY ?? 3),
});
const svc = await startService({
  hamilton: h,
  port: Number(process.env.PORT ?? 4141),
  extraRoutes: simsupRoutes(h, Date.now),
});
console.log(`HAMILTON is running. MCP: ${svc.url}/mcp   Board: ${svc.url}/board   Events: ${svc.url}/events`);
const stop = async () => {
  await svc.close();
  h.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
