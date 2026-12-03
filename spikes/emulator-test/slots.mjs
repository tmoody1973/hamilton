// Read the Executive's job slots ("core sets") from the live emulator.
// Addresses come from assembling reference/apollo-11 with yaYUL (build/listing.txt), not from guessing.
import { boot, run, oct } from "./harness.mjs";

export const ADDR = { NEWJOB: 0o67, MPAC: 0o154, PRIORITY0: 0o167, REDOCTR: 0o320, FAILREG: 0o375, VAC1USE: 0o400 };
export const CORE_SETS = 8, SET_STRIDE = 12;

export function readSlots(e) {
  const out = [];
  for (let k = 0; k < CORE_SETS; k++) {
    const base = ADDR.MPAC + k * SET_STRIDE;
    const pri = e[ADDR.PRIORITY0 + k * SET_STRIDE];
    out.push({ set: k, base: oct(base, 4), priority: pri, free: pri === 0o77777, loc: e[base + 8], raw: pri });
  }
  return out;
}
export const describe = (s) => `set ${s.set} @${s.base}: priority ${oct(s.priority, 5)} ${s.free ? "FREE (-0)" : s.priority & 0o40000 ? "dormant/sleeping (negative)" : "ACTIVE"}`;
export const alarms = (e) => [0, 1, 2].map((i) => e[ADDR.FAILREG + i]);

if (process.argv[1].endsWith("slots.mjs")) {
  const h = await boot();
  const e = h.erasable();
  for (const steps of [0, 100_000, 400_000, 2_000_000]) {
    if (steps) run(h, steps - (h.agc.totalSteps ?? 0));
    h.agc.totalSteps = steps;
    console.log(`\n--- after ${steps} steps (~${(steps * 11.72e-6).toFixed(1)} s of AGC time)  REDOCTR=${oct(e[ADDR.REDOCTR])}  NEWJOB=${oct(e[ADDR.NEWJOB], 5)}  FAILREG=${alarms(e).map((x) => oct(x, 5)).join(" ")}`);
    readSlots(e).forEach((s) => console.log("  " + describe(s)));
  }
}
