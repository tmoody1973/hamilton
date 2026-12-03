// Kiro Crew starts this file as the HAMILTON app's backend. It runs the same HAMILTON service as
// `pnpm hamilton serve`, bundled into ./hamilton-server.mjs, and keeps the board in the app's own
// data folder so it survives a Crew restart or an app update.
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 5)) {
  console.error(`HAMILTON needs Node 22.5 or newer for its built-in SQLite. This is Node ${process.versions.node}.`);
  process.exit(1);
}
const crewHome = process.env.KIROCREW_HOME ?? join(homedir(), ".kiro", "crew");
const dataDir = join(crewHome, "apps", process.env.KIROCREW_APP_NAME ?? "hamilton", "data");
mkdirSync(dataDir, { recursive: true });
process.env.PORT ??= "9141";
process.env.HAMILTON_DB ??= join(dataDir, "hamilton.db");
process.env.HAMILTON_CAPACITY ??= "3";
process.argv[2] = "serve";
await import("./hamilton-server.mjs");
