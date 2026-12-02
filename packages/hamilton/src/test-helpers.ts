import { Hamilton } from "./hamilton.js";
import type { Priority } from "./types.js";

export const SEC = 1000;
export const MIN = 60 * SEC;

export function make(capacity = 2, extra: Partial<ConstructorParameters<typeof Hamilton>[0]> = {}): Hamilton {
  return new Hamilton({ path: ":memory:", capacity, ...extra });
}

export function add(h: Hamilton, id: string, priority: Priority, now = 0, title = `Task ${id}`) {
  const r = h.addTask({ id, title, priority }, now);
  if (!r.ok) throw new Error(r.reason);
  return r.task;
}
