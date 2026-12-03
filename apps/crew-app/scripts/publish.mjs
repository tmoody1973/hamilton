// Copies the built app into a standalone folder for the hamilton-crew-app repo.
// Usage: pnpm --filter crew-app build && node scripts/publish.mjs <target-dir>
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
const target = process.argv[2];
if (!target) throw new Error("Give the target folder");
for (const f of ["backend/hamilton-server.mjs", "ui/dist/index.mjs"]) if (!existsSync(f)) throw new Error(`${f} is missing: run the build first`);
mkdirSync(target, { recursive: true });
for (const p of ["app.json", "README.md", "agents", "skills", "assets", "backend", "ui/dist", "ui/src", "ui/vite.config.ts", "scripts/stage-switch-demo.sh"]) {
  rmSync(join(target, p), { recursive: true, force: true });
  cpSync(p, join(target, p), { recursive: true });
}
cpSync("../../LICENSE", join(target, "LICENSE"));
console.log(`Published the built app to ${target}`);
