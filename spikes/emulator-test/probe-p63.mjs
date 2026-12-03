import { boot, run, oct } from "./harness.mjs";
import { type } from "./dsky.mjs";
import { readSlots, alarms, ADDR } from "./slots.mjs";

const REG = { VERB: 0o1001, NOUN: 0o1002, MOD: 0o1011 };
const show = (h, label) => {
  const e = h.erasable();
  const busy = readSlots(e).filter((s) => !s.free).map((s) => `set${s.set}=${oct(s.priority, 5)}`);
  console.log(`${label.padEnd(34)} VERBREG=${e[REG.VERB]} NOUNREG=${e[REG.NOUN]} MODREG=${e[REG.MOD]}  REDOCTR=${e[ADDR.REDOCTR]}  FAILREG=${alarms(e).map((x) => oct(x, 4)).join("/")}  busy slots: ${busy.join(" ") || "none"}`);
};

const h = await boot();
run(h, 300_000);
show(h, "booted, idle");
type(h, "V16N65E");
show(h, "after V16 N65 E (clock display)");
type(h, "V37E63E");
show(h, "after V37 E 63 E (landing P63)");
run(h, 600_000);
show(h, "7 simulated seconds later");
const e = h.erasable();
console.log("lamps (ch 011 / 163):", oct(h.channels.get(0o11) ?? 0, 5), oct(h.channels.get(0o163) ?? 0, 5));
