// Sound is off by default. These are plain synthesized tones, not recordings. Nothing plays unless the switch is on.
let ctx: AudioContext | null = null;

export function beep(kind: "key" | "alarm" | "file"): void {
  try {
    ctx ??= new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const [freq, ms] = kind === "alarm" ? [440, 220] : kind === "file" ? [660, 120] : [880, 40];
    o.frequency.value = freq;
    g.gain.value = 0.04;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + ms / 1000);
  } catch {
    // No audio available. The game works without it.
  }
}
