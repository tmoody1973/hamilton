import { boot, run, oct } from "./harness.mjs";
import { KEY } from "./dsky.mjs";
import { readSlots, ADDR } from "./slots.mjs";
const h = await boot(); run(h, 300_000);
const e = h.erasable(); const seen = new Map();
for (let p = 0; p < 150; p++) {
  h.agc.keyPress(KEY[1]);
  for (let k = 0; k < 6; k++) {
    h.agc.stepCpu(50); h.agc.readAllIo();
    readSlots(e).filter((s) => !s.free && s.priority !== 0o30110).forEach((s) => {
      const base = ADDR.MPAC + s.set * 12, key = `pri ${oct(s.priority, 5)} loc ${oct(e[base + 8], 4)} bankset ${oct(e[base + 9], 5)}`;
      seen.set(key, (seen.get(key) ?? 0) + 1);
    });
  }
}
console.log([...seen.entries()].map(([k, v]) => `${v}x ${k}`).join("\n") || "none seen");
