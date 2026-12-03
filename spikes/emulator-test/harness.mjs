// Spike harness (throwaway). Runs webAGC (GPL-2.0-or-later, by Michael Karl Franzl) under Node.
// Only the way the .wasm file is read is changed; webAGC's own files are untouched.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const wasmPath = join(here, "webAGC/src/yaAGC.wasm");

// webAGC reads its .wasm with fetch + compileStreaming, which Node cannot do for a local file.
globalThis.fetch = async (u) => u;
WebAssembly.compileStreaming = async () => WebAssembly.compile(readFileSync(wasmPath));

const { default: WebAGC } = await import("./webAGC/src/webAGC.js");

export const ROM_PATH = join(here, "webAGC/demo/agc/Luminary099.bin");

export async function boot({ rom = ROM_PATH } = {}) {
  const channels = new Map(); // last value seen on each output channel
  const lamps = { v: 0 };
  const agc = new WebAGC({
    onChannelUpdate: (c, v) => channels.set(c, v),
    onDSKYLightsUpdate: (v) => (lamps.v = v),
  });
  await agc.ready();
  await agc.loadRom(readFileSync(rom));
  agc.reset();
  agc.totalSteps = 0;
  return { agc, channels, lamps, erasable: () => agc.getErasable() };
}

/** Step the CPU and drain output channels, in chunks so signals are seen in order. */
export function run(h, steps, chunk = 2000) {
  for (let done = 0; done < steps; done += chunk) {
    h.agc.stepCpu(Math.min(chunk, steps - done));
    h.agc.readAllIo();
  }
}

export const oct = (n, w = 0) => n.toString(8).padStart(w, "0");
