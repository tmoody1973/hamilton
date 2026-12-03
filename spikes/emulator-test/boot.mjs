import { boot, run, oct } from "./harness.mjs";
import { statSync } from "node:fs";
import { ROM_PATH } from "./harness.mjs";

console.log("rom bytes:", statSync(ROM_PATH).size, "(36 banks x 1024 words x 2 bytes =", 36 * 1024 * 2, ")");
const h = await boot();
console.log("emulator version string:", h.agc.version());
const e = h.erasable();
console.log("erasable length:", e.length, "words; non-zero before running:", [...e].filter((x) => x !== 0).length);
run(h, 200_000); // about 2.3 simulated seconds at 11.72 us per instruction
console.log("after 200k steps, non-zero erasable words:", [...e].filter((x) => x !== 0).length);
console.log("output channels seen (octal channel: value):");
for (const [c, v] of [...h.channels.entries()].sort((a, b) => a[0] - b[0])) console.log("  ", oct(c, 3), ":", oct(v, 5));
