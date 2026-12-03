// Step 6: record the Executive's job slots before, at, and after a real 1202, from the unmodified program.
import { readFileSync, writeFileSync } from "node:fs";
import { boot, run, oct } from "./harness.mjs";
import { KEY, type } from "./dsky.mjs";
import { readSlots, alarms, ADDR } from "./slots.mjs";
import { pump } from "./steal.mjs";
import { REAL_OVERFLOW } from "./storm.mjs";

import { nameOf } from "./labels.mjs";

const CYCLE_US = 11.72;
export async function record({ gap = 300, steal = 0.13, presses = 400, before = null } = {}) {
  const h = await boot();
  run(h, 300_000);
  if (before) before(h);
  const e = h.erasable();
  const snap = () => ({
    cycles: h.agc.totalSteps, redoctr: e[ADDR.REDOCTR], newjob: oct(e[ADDR.NEWJOB], 5), failreg: alarms(e).map((x) => oct(x, 4)),
    slots: readSlots(e).map((s) => ({ set: s.set, free: s.free, priority: oct(s.priority, 5), loc: oct(s.loc, 4), job: s.free ? null : nameOf(s.loc, e[ADDR.MPAC + s.set * 12 + 9]), bankset: oct(e[ADDR.MPAC + s.set * 12 + 9], 5) })),
  });
  h.agc.totalSteps = 0;
  const log = { cause: `${presses} max key interrupts, one every ${gap} cycles (${(gap * CYCLE_US / 1000).toFixed(1)} ms), plus ${Math.round(steal * 100)}% of cycles stolen with radar CDU counter pulses (CDUT)`, events: [] };
  let prev = snap();
  log.events.push({ kind: "start", ...prev });
  let hit = null;
  for (let i = 1; i <= presses && !hit; i++) {
    h.agc.keyPress(KEY[1]);
    pump(h, gap, steal);
    const s = snap();
    const used = s.slots.filter((x) => !x.free).length;
    if (used !== prev.slots.filter((x) => !x.free).length) log.events.push({ kind: "slots_changed", press: i, used, ...s });
    hit = REAL_OVERFLOW(alarms(e));
    if (hit) log.events.push({ kind: "alarm", code: oct(hit, 4), press: i, microsecondsOfAgcTime: Math.round(h.agc.totalSteps * CYCLE_US), ...s });
    prev = s;
  }
  if (!hit) return { ...log, result: "no 1202" };
  // The flood stops. Let the machine run and watch the software's own restart.
  const redoAtAlarm = e[ADDR.REDOCTR];
  let waited = 0, restarted = false;
  while (waited < 200_000 && !restarted) {
    pump(h, 100, steal);
    waited += 100;
    // The software restart clears every core set back to -0 and rebuilds only the jobs its restart tables protect.
    if (!readSlots(e).some((x) => x.priority !== 0o30110 && !x.free) && readSlots(e).filter((x) => !x.free).length < 8) {
      restarted = true;
      log.events.push({ kind: "restart", cyclesAfterAlarm: waited, redoctrChanged: e[ADDR.REDOCTR] !== redoAtAlarm, lamps: { ch11: oct(h.channels.get(0o11) ?? 0, 5), ch163: oct(h.channels.get(0o163) ?? 0, 5) }, ...snap() });
    }
  }
  pump(h, 300_000, 0);
  log.events.push({ kind: "settled", ...snap() });
  return { ...log, result: restarted ? "1202 raised and software restarted by itself" : "1202 raised, no restart seen" };
}

if (process.argv[1].endsWith("record-1202.mjs")) {
  const variant = process.argv[2];
  const r = variant === "monitor" ? await record({ before: (h) => type(h, "V16N65E") }) : await record();
  console.log("variant:", variant ?? "idle machine");
  console.log("cause:", r.cause, "\nresult:", r.result);
  for (const ev of r.events) {
    const used = ev.slots.filter((x) => !x.free);
    console.log(`\n[${ev.kind}] ${ev.press ? "press " + ev.press : ""} REDOCTR=${ev.redoctr} NEWJOB=${ev.newjob} FAILREG=${ev.failreg.join("/")}  slots in use: ${used.length}/8`);
    if (ev.kind !== "start" && ev.kind !== "slots_changed") used.forEach((s) => console.log(`   set ${s.set}: priority ${s.priority}  loc ${s.loc} bank ${s.bankset}  ${s.job}`));
  }
  const out = variant === "monitor" ? "recording-1202-monitor.json" : "recording-1202.json";
  writeFileSync(out, JSON.stringify(r, null, 1));
  console.log("\nsaved", out);
}
