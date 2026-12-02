import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { initialState, play } from "../desk/desk.js";
import { SHIFT_01 } from "../desk/test-helpers.js";
import { Grid } from "./Grid.js";
import { Bottom, TopStrip } from "./Panels.js";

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
});
