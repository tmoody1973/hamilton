// Control experiment: steal time from an otherwise idle Luminary 099 and watch for 1201/1202.
import { boot, run, oct } from "./harness.mjs";
import { type } from "./dsky.mjs";
import { readSlots, alarms, ADDR } from "./slots.mjs";
import { pump } from "./steal.mjs";
import { REAL_OVERFLOW } from "./storm.mjs";

const SECONDS = 20, CYCLES = Math.round(SECONDS / 11.72e-6);
for (const [label, busy] of [["idle", false], ["with the clock display running (V16 N65)", true]]) {
  for (const f of [0.13, 0.5, 0.9, 0.98]) {
    const h = await boot();
    run(h, 300_000);
    if (busy) type(h, "V16N65E");
    const e = h.erasable();
    let peak = 0, hit = null;
    for (let done = 0; done < CYCLES && !hit; done += 20_000) {
      pump(h, 20_000, f);
      peak = Math.max(peak, readSlots(e).filter((s) => !s.free).length);
      hit = REAL_OVERFLOW(alarms(e));
    }
    console.log(`${label.padEnd(42)} steal ${String(Math.round(f * 100)).padStart(2)}%: peak slots in use ${peak}/8 over ${SECONDS} s of AGC time -> ${hit ? "REAL " + oct(hit, 4) : "no 1201/1202"}`);
  }
}
