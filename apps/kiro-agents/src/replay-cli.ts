import { runReplay } from "./replay.js";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const value = (name: string, fallback: number) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? Number(args[i + 1]) : fallback;
};

if (flag("--help")) {
  console.log("Usage: pnpm demo:replay [--off] [--long-crash] [--fast] [--port 4141] [--delay 400] [--exit]");
  console.log("  --off    run with HAMILTON off (the comparison take)");
  console.log("  --long-crash  the crashed agent stays down past 2 minutes, so another agent takes its task");
  console.log("  --fast   no pause between ticks");
  console.log("  --exit   stop when the script ends (default keeps the service up for the dashboard)");
  process.exit(0);
}

const off = flag("--off");
const port = value("--port", 4141);
console.log(`Replay: scripted agents, no AI, no Kiro login. HAMILTON is ${off ? "OFF" : "ON"}.`);
console.log(`Watch it: pnpm --filter dashboard dev   (the board connects to http://127.0.0.1:${port})\n`);

const r = await runReplay({
  hamiltonOff: off,
  crashDownTicks: flag("--long-crash") ? 13 : 4,
  port,
  tickDelayMs: flag("--fast") ? 0 : value("--delay", 400),
  keepAlive: !flag("--exit"),
  log: (line) => console.log(`- ${line}`),
});

const c = r.board.tasks.reduce<Record<string, number>>((n, t) => ((n[t.status] = (n[t.status] ?? 0) + 1), n), {});
console.log(`\nDone. ${c.done ?? 0} of ${r.board.tasks.length} tasks finished. Alarms: ${r.alarms.length ? "" : "none"}`);
for (const a of r.alarms) console.log(`  ${a}`);
const redone = r.executions.filter((e) => e.repeat).length;
console.log(`Steps done twice: ${redone}`);
if (r.service && !flag("--exit")) {
  console.log(`\nThe board stays up at ${r.service.url}/board. Press Ctrl-C to stop.`);
  process.on("SIGINT", () => void r.close().then(() => process.exit(0)));
} else {
  await r.close();
}
