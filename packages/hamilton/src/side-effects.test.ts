// Side effects and the pending-step window (spec: .kiro/specs/side-effects).
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { Hamilton, idempotencyKey } from "./hamilton.js";
import { add, make, SEC } from "./test-helpers.js";

/** A pretend payment service. With keys it ignores a repeat, the way Stripe-style idempotency keys work. */
class FakeService {
  charges: string[] = [];
  private seen = new Set<string>();
  charge(what: string, key: string | null): void {
    if (key !== null && this.seen.has(key)) return;
    if (key !== null) this.seen.add(key);
    this.charges.push(what);
  }
}

describe("start_step", () => {
  it("returns the same key on every attempt, and a different key per step", () => {
    const h = make(1);
    add(h, "1", "normal");
    h.nextTask("A", 0);
    const a = h.startStep("A", "1", { stepId: "refund", stepName: "Refund issued" }, SEC);
    const b = h.startStep("A", "1", { stepId: "refund", stepName: "Refund issued" }, 2 * SEC);
    const c = h.startStep("A", "1", { stepId: "email", stepName: "Email sent" }, 3 * SEC);
    expect(a).toMatchObject({ kind: "go", attempt: 1, retry: false });
    expect(b).toMatchObject({ kind: "go", attempt: 2, retry: true });
    expect(a.kind === "go" && b.kind === "go" && a.idempotencyKey === b.idempotencyKey).toBe(true);
    expect(a.kind === "go" && c.kind === "go" && a.idempotencyKey !== c.idempotencyKey).toBe(true);
    expect(a.kind === "go" && a.idempotencyKey).toBe(idempotencyKey("1", "refund"));
  });
  it("refuses a step that is already saved, and an agent that does not hold the task", () => {
    const h = make(1);
    add(h, "1", "normal");
    h.nextTask("A", 0);
    h.saveProgress("A", "1", { stepId: "refund", stepName: "Refund issued" }, SEC);
    expect(h.startStep("A", "1", { stepId: "refund", stepName: "Refund issued" }, 2 * SEC)).toEqual({ kind: "done" });
    expect(h.startStep("B", "1", { stepId: "email", stepName: "Email" }, 2 * SEC).kind).toBe("refused");
    expect(h.startStep("A", "1", { stepId: "done", stepName: "done" }, 2 * SEC).kind).toBe("refused");
  });
  it("reports a started-but-unsaved step to the next session, with its key, and clears it on save", () => {
    const h = make(1);
    add(h, "1", "normal");
    h.nextTask("A", 0);
    h.startStep("A", "1", { stepId: "refund", stepName: "Refund issued" }, SEC);
    // Agent A crashes here, after the refund call and before the save. A new session asks where it was.
    const w = h.whereWasI("A", 2 * SEC);
    expect(w.kind).toBe("resume");
    expect(w.kind === "resume" && w.task.pendingStep).toMatchObject({ stepId: "refund", idempotencyKey: idempotencyKey("1", "refund"), attempts: 1 });
    h.saveProgress("A", "1", { stepId: "refund", stepName: "Refund issued" }, 3 * SEC);
    expect(h.getTask("1")!.pendingStep).toBeNull();
  });
  it("keeps the start record through a restart of HAMILTON itself", () => {
    const path = join(mkdtempSync(join(tmpdir(), "ham-")), "b.db");
    const h = new Hamilton({ path, capacity: 1 });
    h.addTask({ id: "1", title: "Refund", priority: "normal" }, 0);
    h.nextTask("A", 0);
    h.startStep("A", "1", { stepId: "refund", stepName: "Refund issued" }, SEC);
    h.restart();
    expect(h.getTask("1")!.pendingStep?.stepId).toBe("refund");
    h.close();
  });
  it("hands out no key and tracks nothing when HAMILTON is off", () => {
    const h = make(1);
    h.setMode("off", 0);
    add(h, "1", "normal");
    h.nextTask("A", 0);
    expect(h.startStep("A", "1", { stepId: "refund", stepName: "Refund" }, SEC)).toEqual({ kind: "go", idempotencyKey: null, attempt: 1, retry: false });
    expect(h.getTask("1")!.pendingStep).toBeNull();
  });
});

describe("property: each side effect happens exactly once, whatever the crash point", () => {
  type Crash = "none" | "before_call" | "after_call_before_save" | "after_save";
  const crash = fc.constantFrom<Crash>("none", "before_call", "after_call_before_save", "after_save");

  /** One agent works through side-effect steps, crashing where told; a new session resumes. Returns the charges made. */
  function run(steps: number, crashes: Crash[], useKeys: boolean): string[] {
    const h = make(1);
    const svc = new FakeService();
    add(h, "t", "normal");
    let now = 0;
    const tick = () => (now += SEC);
    h.nextTask("A", tick());
    let pending = [...crashes];
    for (let guard = 0; guard < 200; guard++) {
      const t = h.getTask("t")!;
      if (t.status === "done") break;
      const next = Array.from({ length: steps }, (_, i) => `s${i}`).find((s) => !t.completedSteps.includes(s));
      if (!next) { h.saveProgress("A", "t", { stepId: "done", stepName: "done" }, tick()); continue; }
      const c = pending.shift() ?? "none";
      const restartSession = () => { now += 3 * SEC; h.whereWasI("A", tick()); };
      if (c === "before_call") { restartSession(); continue; }
      const s = h.startStep("A", "t", { stepId: next, stepName: next }, tick());
      if (s.kind !== "go") continue;
      svc.charge(next, useKeys ? s.idempotencyKey : null);
      if (c === "after_call_before_save") { restartSession(); continue; }
      h.saveProgress("A", "t", { stepId: next, stepName: next }, tick());
      if (c === "after_save") restartSession();
    }
    expect(h.getTask("t")!.status).toBe("done");
    h.close();
    return svc.charges;
  }

  it("with keys: every step charges exactly once for any crash points", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 5 }), fc.array(crash, { maxLength: 12 }), (steps, crashes) => {
        const charges = run(steps, crashes, true);
        for (let i = 0; i < steps; i++) expect(charges.filter((c) => c === `s${i}`)).toHaveLength(1);
      }),
      { numRuns: 300 },
    );
  });
  it("without keys, a crash between the call and the save charges twice (the window the keys close)", () => {
    const charges = run(1, ["after_call_before_save"], false);
    expect(charges).toEqual(["s0", "s0"]);
    expect(run(1, ["after_call_before_save"], true)).toEqual(["s0"]);
  });
});
