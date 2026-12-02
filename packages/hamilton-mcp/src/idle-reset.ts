import type { Hamilton } from "hamilton";

export interface IdleResetOptions {
  /** Clear the board after this long with no activity. */
  idleMs: number;
  now: () => number;
  /** How often to look. Default one minute. Use 0 to look only when `check` is called. */
  checkEveryMs?: number;
}

/**
 * The hosted demo clears itself after it has been idle, so a visitor can't leave it in a broken
 * or confusing state. It only clears a board that has something on it, so it never loops.
 */
export class IdleReset {
  private last: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private unsubscribe: () => void;

  constructor(private h: Hamilton, private o: IdleResetOptions) {
    this.last = o.now();
    this.unsubscribe = h.subscribe(() => {
      this.last = o.now();
    });
    const every = o.checkEveryMs ?? 60_000;
    if (every > 0) {
      this.timer = setInterval(() => this.check(), every);
      this.timer.unref();
    }
  }

  /** Reset if the board has content and has been idle long enough. Returns true if it reset. */
  check(): boolean {
    const now = this.o.now();
    if (now - this.last < this.o.idleMs) return false;
    const b = this.h.getBoard(now);
    if (b.tasks.length === 0 && b.agents.length === 0 && b.alarms.length === 0) return false;
    this.h.reset(now);
    this.last = now; // the reset itself is not activity worth waiting for, but do not reset again at once
    return true;
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.unsubscribe();
  }
}
