import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { initialState, play, reduce } from "../desk/desk.js";
import { SHIFT_01 } from "../desk/test-helpers.js";
import { Grid } from "./Grid.js";
import { Bottom, TopStrip } from "./Panels.js";
import { evaluate } from "../desk/rules.js";
import type { Action } from "../desk/desk.js";

/** Play shift-01 up to record n (0-based), filing the supported verdict each time. */
function toRecord(n: number): ReturnType<typeof play> {
  const actions: Action[] = [{ type: "START", at: 0 }];
  let at = 0;
  for (let i = 0; i < n; i++) {
    at += 5;
    actions.push({ type: "SELECT", verdict: evaluate(SHIFT_01, i).supported, at }, { type: "SIGN", at: at + 1 });
    at += 1;
  }
  return play(SHIFT_01, actions);
}

const started = play(SHIFT_01, [{ type: "START", at: 0 }]);
const noop = () => {};
const grid = (state = started) =>
  renderToString(<Grid shift={SHIFT_01} state={state} sound={false} onSound={noop} onOpen={noop} onClose={noop} onCheck={noop} onFinding={noop} />);

describe("the desk screen", () => {
  it("shows the real record: five-digit code, 1969 name, set-by, mark, source line and a link at the pinned commit", () => {
    const html = grid();
    expect(html).toContain("01202");
    expect(html).toContain("EXECUTIVE OVERFLOW - NO CORE SETS");
    expect(html).toContain("EXEC");
    expect(html).toContain("ASSEMBLY_AND_OPERATION_INFORMATION.agc");
    expect(html).toMatch(/line <!-- -->967/);
    expect(html).toContain("https://github.com/chrislgarry/apollo-11/blob/e7576d5/Luminary099/ASSEMBLY_AND_OPERATION_INFORMATION.agc#L967");
  });

  it("labels what is authored", () => {
    const html = grid() + renderToString(<TopStrip shift={SHIFT_01} state={started} />);
    expect(html).toContain("Authored radio text");
    expect(html).toContain("Illustrative mission telemetry");
  });

  it("says which checks are not available before they are pressed, and disables them", () => {
    const html = grid();
    expect(html).toContain("NOT AVAILABLE");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>(?:(?!<\/button>).)*CREW/s);
  });

  it("covers the evidence while the rulebook is open, but keeps instruments and propellant", () => {
    const open = play(SHIFT_01, [{ type: "START", at: 0 }, { type: "OPEN_RULEBOOK", at: 1 }]);
    const html = grid(open) + renderToString(<TopStrip shift={SHIFT_01} state={open} />);
    expect(html).not.toContain("ATTACHED EVIDENCE");
    expect(html).not.toContain("GUIDANCE: STILL FLYING");
    expect(html).not.toContain("FIRST ARRIVAL OF THIS CODE");
    expect(html).toContain("INSTRUMENTS");
    expect(html).toContain("PROPELLANT REMAINING");
    // The book still says which case it is for.
    expect(html).toMatch(/alarm (<!-- -->)?01202/);
  });

  it("lists exactly the six alarm definitions from the engine's reference, with levels", () => {
    const open = play(SHIFT_01, [{ type: "START", at: 0 }, { type: "OPEN_RULEBOOK", at: 1 }]);
    const html = grid(open);
    for (const code of ["01202", "01201", "01203", "01204", "01105", "01107"]) expect(html).toContain(code);
    expect(html).not.toContain("00214");
    expect(html).toContain("stopped");
    expect(html).toContain("Authored training rules");
  });

  it("disables SIGN & FILE until a verdict is selected, and shows five empty citation rings", () => {
    const html = renderToString(<Bottom shift={SHIFT_01} state={started} onSelect={noop} onSign={noop} />);
    expect(html).toMatch(/<button[^>]*disabled[^>]*>SIGN/);
    expect((html.match(/class="ring "/g) ?? []).length).toBe(5);
    expect(html).toContain("Selection is reversible. Filing is not.");
    const picked = play(SHIFT_01, [{ type: "START", at: 0 }, { type: "SELECT", verdict: "GO", at: 1 }]);
    expect(renderToString(<Bottom shift={SHIFT_01} state={picked} onSelect={noop} onSign={noop} />)).not.toMatch(/<button[^>]*disabled[^>]*>SIGN/);
  });

  it("shows a citation and its reason after an unsupported call", () => {
    const wrong = play(SHIFT_01, [{ type: "START", at: 0 }, { type: "SELECT", verdict: "ABORT", at: 1 }, { type: "SIGN", at: 2 }]);
    const html = renderToString(<Bottom shift={SHIFT_01} state={wrong} onSelect={noop} onSign={noop} />);
    expect(html).toContain("Procedure citation");
    expect(html).toContain("no rule in force called for stopping");
    expect(html).toContain("ring ring-on");
  });

  it("starts with propellant full and the intro phase", () => {
    expect(initialState(SHIFT_01).fuel).toBe(600);
  });

  it("shows bulletin B1 with a NEW tag on the first record after it, and without the tag on the next", () => {
    const r6 = toRecord(5);
    expect(r6.index).toBe(5);
    expect(grid(r6)).toContain("BULLETIN");
    expect(grid(r6)).toContain(">NEW<");
    expect(grid(toRecord(6))).not.toContain(">NEW<");
    expect(grid(toRecord(4))).not.toContain("BULLETIN");
  });

  it("shows the restart screen with the full keypad and the V37 prompt", () => {
    const r9 = toRecord(8);
    expect(r9.restart).not.toBeNull();
    const html = grid(r9);
    expect(html).toContain("RESTART");
    expect(html).toContain("PROGRAM INTERRUPTED. RE-ENTER THE PHASE.");
    expect(html).toContain("V37 _ _");
    for (const k of ["VERB", "NOUN", "CLR", "ENTR", "KEY REL", "RSET", "PRO", "HELP"]) expect(html).toContain(`>${k}</button>`);
    expect((html.match(/class="key kp/g) ?? []).length).toBe(20);
    // The alarm evidence and the checks are not on the page during a restart.
    expect(html).not.toContain("ATTACHED EVIDENCE");
    expect(html).not.toContain("RUN CHECK");
    expect(html).toContain("No GO / ABORT during re-entry.");
    expect(html).toContain("CLOSED DURING RE-ENTRY");
    expect(html).toContain("Same code 18 seconds earlier.");
  });

  it("disables GO, ABORT and SIGN & FILE during a restart and says why", () => {
    const html = renderToString(<Bottom shift={SHIFT_01} state={toRecord(8)} onSelect={noop} onSign={noop} />);
    expect(html).toContain("PROGRAM RE-ENTRY ACTIVE");
    expect(html).toContain("Verdict controls disabled.");
    expect((html.match(/<button[^>]*disabled[^>]*>(GO|ABORT|SIGN)/g) ?? []).length).toBe(3);
  });

  it("shows RE-ENTRY in the guidance box, and the countdown on the restart card", () => {
    const r9 = toRecord(8);
    expect(renderToString(<TopStrip shift={SHIFT_01} state={r9} />)).toContain("RE-ENTRY");
    expect(grid(r9)).toMatch(/RE-ENTRY WINDOW (<!-- -->)?[0-9]+(<!-- -->)? s/);
  });

  it("lets the player decide once the program is re-entered, and the next record has no restart", () => {
    const r9 = toRecord(8);
    const keys = ["VERB", "3", "7", "ENTR", "6", "5", "ENTR"].map((key, i) => ({ type: "KEY", key, at: r9.now + 1 + i * 0.3 })) as Action[];
    const after = keys.reduce((st, a) => reduce(SHIFT_01, st, a), r9);
    expect(after.restart).toBeNull();
    expect(renderToString(<Bottom shift={SHIFT_01} state={after} onSelect={noop} onSign={noop} />)).not.toContain("PROGRAM RE-ENTRY ACTIVE");
    const filed = reduce(SHIFT_01, reduce(SHIFT_01, after, { type: "SELECT", verdict: "GO", at: r9.now + 5 }), { type: "SIGN", at: r9.now + 6 });
    expect(filed.index).toBe(9);
    expect(filed.restart).toBeNull();
  });
});
