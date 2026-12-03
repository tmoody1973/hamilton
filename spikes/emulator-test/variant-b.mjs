import { boot, run, oct } from "./harness.mjs";
import { KEY, type } from "./dsky.mjs";
import { readSlots, alarms, ADDR } from "./slots.mjs";
import { pump } from "./steal.mjs";
import { REAL_OVERFLOW } from "./storm.mjs";

const REG = { VERB: 0o1001, NOUN: 0o1002, MOD: 0o1011, DSP: 0o1023 };
const h = await boot();
run(h, 300_000);
type(h, "V16N65E");
const e = h.erasable();
const line = (l) => {
  const used = readSlots(e).filter((s) => !s.free);
  console.log(`${l.padEnd(34)} VERB ${e[REG.VERB]} NOUN ${e[REG.NOUN]} MODREG ${e[REG.MOD]} slots ${used.length}/8 ${used.map((s) => `[${s.set}:${oct(s.priority, 5)} loc ${oct(s.loc, 4)}]`).join(" ")}  display words ${[0, 1, 2, 3, 4, 5].map((i) => oct(e[REG.DSP + i], 5)).join(" ")}`);
};
line("monitor running, before the flood");
run(h, 20_000); line("   ... 0.23 s later (display ticking?)");
run(h, 20_000); line("   ... 0.47 s later");
let hit = null;
for (let i = 1; i <= 400 && !hit; i++) {
  h.agc.keyPress(KEY[1]);
  pump(h, 300, 0.13);
  hit = REAL_OVERFLOW(alarms(e));
  if (i % 3 === 0 || hit) line(`flood press ${i}`);
}
console.log("1202 detected:", hit ? oct(hit, 4) : "no", " FAILREG", alarms(e).map((x) => oct(x, 4)).join("/"));
for (let k = 0; k < 6; k++) { run(h, 3_000); line(`restart settling +${(k + 1) * 3000} cycles`); }
run(h, 200_000); line("2.3 s after restart");
run(h, 20_000); line("   ... and a moment later");
