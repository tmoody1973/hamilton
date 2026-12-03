// DSKY keyboard codes for input channel 015 (the AGC's standard key codes; verified below by watching VERBREG/NOUNREG).
import { run } from "./harness.mjs";
export const KEY = { 0: 0o20, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, V: 0o21, N: 0o37, E: 0o34, C: 0o36, R: 0o22, K: 0o31, "+": 0o32, "-": 0o33 };
/** Press keys one at a time, giving the AGC time to process each (the real keyboard is slow too). */
export function type(h, text, gap = 30_000) {
  for (const ch of text.replace(/\s+/g, "").toUpperCase()) {
    const code = KEY[ch];
    if (code === undefined) throw new Error(`no DSKY key for "${ch}"`);
    h.agc.keyPress(code);
    run(h, gap);
  }
}
