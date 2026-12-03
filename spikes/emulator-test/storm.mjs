// Keyboard-interrupt storm: every key press makes the real KEYRUPT1 request a CHARIN job from the real Executive.
// Nothing here edits memory or fakes an alarm: we only write to input channel 015, like a very fast keyboard.
import { boot, run, oct } from "./harness.mjs";
import { KEY } from "./dsky.mjs";
import { readSlots, alarms, ADDR } from "./slots.mjs";
import { pump } from "./steal.mjs";

export const REAL_OVERFLOW = (list) => list.find((a) => a === 0o1202 || a === 0o1201);

export async function storm({ gap, presses = 300, steal = 0, key = KEY[1], warm = 300_000 }) {
  const h = await boot();
  run(h, warm);
  const e = h.erasable();
  const before = { redo: e[ADDR.REDOCTR], alarms: alarms(e) };
  const trace = [];
  for (let i = 1; i <= presses; i++) {
    h.agc.keyPress(key);
    pump(h, gap, steal);
    const slots = readSlots(e);
    const used = slots.filter((s) => !s.free).length;
    trace.push(used);
    const hit = REAL_OVERFLOW(alarms(e));
    if (hit) return { alarmed: true, code: hit, press: i, slots, redo: e[ADDR.REDOCTR], failreg: alarms(e), trace };
  }
  return { alarmed: false, trace, slots: readSlots(e), failreg: alarms(e), redo: e[ADDR.REDOCTR] };
}

if (process.argv[1].endsWith("storm.mjs")) {
  for (const [gap, steal] of [[3000, 0], [800, 0], [400, 0], [300, 0], [250, 0], [200, 0], [150, 0], [100, 0], [300, 0.13], [250, 0.13], [200, 0.13], [150, 0.13], [100, 0.13]]) {
    const r = await storm({ gap, steal });
    const peak = Math.max(...r.trace);
    console.log(`gap ${String(gap).padStart(5)} cycles, steal ${String(Math.round(steal * 100)).padStart(2)}%: peak slots in use ${peak}/8, ${r.alarmed ? "REAL " + oct(r.code, 4) + " at press " + r.press + "  FAILREG=" + r.failreg.map((x) => oct(x, 4)).join("/") + " REDOCTR=" + r.redo : "no alarm"}`);
  }
}
