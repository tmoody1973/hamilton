// Records real runs of the unmodified Luminary 099 under a flood of key interrupts, at several rates,
// for the Referee page. Nothing is edited in the emulator: the only inputs are key interrupts (channel 015)
// and radar-style counter pulses (CDUT). Output: apps/apollo/referee/emulator-runs.json
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { boot, run, oct, ROM_PATH } from "./harness.mjs";
import { KEY } from "./dsky.mjs";
import { readSlots, alarms, ADDR } from "./slots.mjs";
import { nameOf } from "./labels.mjs";
import { REAL_OVERFLOW } from "./storm.mjs";

const CYCLE_US = 11.72, SUB = 50; // sample the job slots every 50 cycles (0.59 ms of AGC time)
const GAPS = [1200, 600, 400, 300, 200, 100];
const STEALS = [0, 0.13];
const NO_ALARM_PRESSES = 60;

function pulses(h, n) { for (let i = 0; i < n; i++) h.agc.writeIo(0x80 | 0o35, 1); }

async function recordRun(gap, steal) {
  const h = await boot();
  run(h, 300_000);
  const e = h.erasable();
  const t0 = 0; h.agc.totalSteps = 0;
  let cycle = 0, carry = 0, press = 0, last = "";
  const samples = [], presses = [];
  let alarm = null, restart = null;

  const slotInfo = () => readSlots(e).filter((s) => !s.free).map((s) => ({
    set: s.set, priority: oct(s.priority, 5),
    job: s.loc === 0 ? "running now" : nameOf(s.loc, e[ADDR.MPAC + s.set * 12 + 9]),
  }));
  const sample = (force = false) => {
    const busy = slotInfo(), failreg = alarms(e).map((x) => oct(x, 4));
    const key = JSON.stringify([busy, failreg]);
    if (force || key !== last) { samples.push({ c: cycle, busy, failreg }); last = key; }
  };
  const advance = (n) => {                 // step n cycles with the radar-style theft, sampling as we go
    for (let done = 0; done < n; done += SUB) {
      const m = Math.min(SUB, n - done);
      carry += m * steal;
      const k = Math.floor(carry); carry -= k;
      pulses(h, k);
      h.agc.stepCpu(m); h.agc.readAllIo();
      cycle += m;
      sample();
    }
  };
  sample(true);
  while (!alarm && press < (gap >= 600 ? NO_ALARM_PRESSES : 400)) {
    press++; presses.push(cycle);
    h.agc.keyPress(KEY[1]);
    advance(gap);
    const hit = REAL_OVERFLOW(alarms(e));
    if (hit) alarm = { cycle, press, code: oct(hit, 4), failreg: alarms(e).map((x) => oct(x, 4)) };
  }
  if (alarm) {
    let waited = 0;
    while (waited < 60_000 && !restart) {
      advance(SUB); waited += SUB;
      if (slotInfo().length === 0) restart = { cycle, cyclesAfterAlarm: cycle - alarm.cycle, lamps: { ch11: oct(h.channels.get(0o11) ?? 0, 5), ch163: oct(h.channels.get(0o163) ?? 0, 5) } };
    }
  }
  advance(2000); // a little after, so the end state is on record
  return {
    id: `gap${gap}-steal${Math.round(steal * 100)}`,
    params: { gapCycles: gap, stealPercent: Math.round(steal * 100), keyInterruptsPerSecond: Math.round(1e6 / (gap * CYCLE_US)) },
    presses, samples, alarm, restart, endCycle: cycle,
  };
}

const runs = [];
for (const steal of STEALS) for (const gap of GAPS) { runs.push(await recordRun(gap, steal)); process.stdout.write(`${runs.at(-1).id}: ${runs.at(-1).alarm ? "1202 at press " + runs.at(-1).alarm.press : "no alarm"}\n`); }

const probe = await boot();
const out = {
  about: "Recorded from the unmodified Apollo 11 lunar module software (Luminary 099) running in the yaAGC emulator. Inputs: key interrupts and radar-style counter pulses only. Nothing was edited or faked.",
  cycleMicroseconds: CYCLE_US,
  slotsInTheProgram: 8,
  emulator: { name: "yaAGC (webAGC build)", version: probe.agc.version(), license: "GPL-2.0-or-later", note: "Not included in this repository. See spikes/emulator-test/setup.sh." },
  rom: { file: "Luminary099.bin (from webAGC's demo)", sha256: createHash("sha256").update(readFileSync(ROM_PATH)).digest("hex"), wordsMatchingAssembledSource: "36860 of 36864 (2 instructions and 2 checksums differ; see REPORT.md)" },
  addresses: "Read from assembling reference/apollo-11: PRIORITY registers at octal 167 + 12 per set; FAILREG at octal 375.",
  generatedBy: "spikes/emulator-test/export-referee-runs.mjs",
  runs,
};
mkdirSync("../../apps/apollo/referee", { recursive: true });
writeFileSync("../../apps/apollo/referee/emulator-runs.json", JSON.stringify(out) + "\n");
console.log("wrote apps/apollo/referee/emulator-runs.json", (JSON.stringify(out).length / 1024).toFixed(0), "KB");
