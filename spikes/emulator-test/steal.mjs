// Counter pulses, the way the rendezvous radar's CDU sent them in 1969.
// writeIo(0x80 | counterAddress, incrementType): yaAGC adds one to that erasable counter and (per agc_engine.c)
// spends the memory cycle on it instead of on an instruction. Types: 0 PINC, 1 PCDU, 2 MINC, 3 MCDU.
import { boot, run, oct } from "./harness.mjs";

export const CDUT = 0o35, CDUS = 0o36; // from assembling reference/apollo-11: "REND RADAR TRUNNION/SHAFT CDU"

export function pump(h, steps, fraction = 0, { counter = CDUT, type = 1, block = 100 } = {}) {
  let carry = 0, sent = 0;
  for (let done = 0; done < steps; done += block) {
    const n = Math.min(block, steps - done);
    carry += n * fraction;
    const k = Math.floor(carry);
    carry -= k;
    for (let i = 0; i < k; i++) h.agc.writeIo(0x80 | counter, type);
    sent += k;
    h.agc.stepCpu(n);
    h.agc.readAllIo();
  }
  return sent;
}

/** Steps until the cold-start restart has finished (alarm 1107 in FAILREG, REDOCTR = 1). */
export async function stepsToRestart(fraction, counter = CDUT) {
  const h = await boot();
  const e = h.erasable();
  let steps = 0;
  while (steps < 400_000) {
    pump(h, 200, fraction, { counter });
    steps += 200;
    if (e[0o320] === 1 && e[0o375] === 0o1107) return { steps, counterValue: e[counter] };
  }
  return { steps: null, counterValue: e[counter] };
}

if (process.argv[1].endsWith("steal.mjs")) {
  console.log("Cycles (CPU steps) needed for the unmodified program to finish its cold-start restart:");
  for (const f of [0, 0.13, 0.5, 0.8]) {
    const r = await stepsToRestart(f);
    console.log(`  pulse load ${String(Math.round(f * 100)).padStart(3)}% of cycles -> ${r.steps} steps   (CDUT counter now ${oct(r.counterValue, 5)})`);
  }
}
