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

const fresh = play(SHIFT_01, [{ type: "START", at: 0 }]);
/** The record after the player has read it on the DSKY (VERB 05 NOUN 09 ENTR). */
const read = (s: ReturnType<typeof play>) => (s.restart ? s : { ...s, readout: { ...s.readout, stage: "shown" as const } });
const started = read(fresh);
const noop = () => {};
const grid = (state = started) =>
  renderToString(<Grid shift={SHIFT_01} state={read(state)} sound={false} onSound={noop} onOpen={noop} onClose={noop} onCheck={noop} onFinding={noop} />);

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

  it("labels what is authored, and what is a real 1969 recording", () => {
    // Record 3 is a 1105, which did not sound on Apollo 11: its radio line is authored.
    const r3 = grid(toRecord(2)) + renderToString(<TopStrip shift={SHIFT_01} state={started} />);
    expect(r3).toContain("Authored radio text");
    expect(r3).toContain("Illustrative mission telemetry");
    // Record 1 is a 1202: once read, the voice loop shows NASA's transcript of the real call.
    const r1 = grid().replace(/<!-- -->/g, "");
    expect(r1).toContain("Real Apollo 11 recording, mission time 102:38:26");
    expect(r1).toContain("It&#x27;s a 1202.");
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
    expect(html).toContain("FUEL LEFT");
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

  it("shows the restart screen, the V37 prompt, and the DSKY keypad with the RESTART light on", () => {
    const r9 = toRecord(8);
    expect(r9.restart).not.toBeNull();
    const html = grid(r9);
    expect(html).toContain("RESTART");
    expect(html).toContain("PROGRAM INTERRUPTED. RE-ENTER THE PHASE.");
    expect(html).toContain("V37 _ _");
    // One keypad on the page: the DSKY's 19 real keys.
    for (const k of ["VERB", "NOUN", "CLR", "ENTR", "RSET", "PRO"]) expect(html).toContain(`>${k}</button>`);
    expect(html).toContain("KEY<br/>REL");
    expect((html.match(/class="dkey/g) ?? []).length).toBe(19);
    expect(html).toContain("lamp lamp-yellow on\">RESTART");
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

// ------------------------------------------------------------ end-of-shift bridge

import { EndScreen } from "./End.js";

function finished(overrides: { skipRestart?: boolean; allGo?: boolean } = {}) {
  const actions: Action[] = [{ type: "START", at: 0 }];
  let at = 0;
  let st = play(SHIFT_01, actions);
  const send = (a: Action) => (st = reduce(SHIFT_01, st, a));
  SHIFT_01.records.forEach((_, i) => {
    if (st.restart && !overrides.skipRestart) {
      const t0 = st.now; // key times are measured from the same moment
      ["VERB", "3", "7", "ENTR", "6", "5", "ENTR"].forEach((key, k) => send({ type: "KEY", key, at: t0 + 0.3 * (k + 1) } as Action));
    }
    if (st.restart) return; // cannot file while restarting
    at = st.now + 5;
    if (i === 0) send({ type: "OPEN_RULEBOOK", at });
    if (i === 0) send({ type: "CLOSE_RULEBOOK", at: at + 1 });
    send({ type: "SELECT", verdict: overrides.allGo ? "GO" : evaluate(SHIFT_01, i).supported, at: at + 2 });
    send({ type: "SIGN", at: at + 3 });
  });
  return st;
}

// React puts invisible comment markers between text pieces; strip them before matching text.
const end = (st: ReturnType<typeof finished>, url?: string) =>
  renderToString(<EndScreen shift={SHIFT_01} state={st} replayUrl={url} onAgain={noop} />).replace(/<!-- -->/g, "");

describe("end of shift", () => {
  it("shows the player's numbers and the HAMILTON line", () => {
    const st = finished();
    expect(st.endedBy).toBe("complete");
    const html = end(st);
    expect(html).toContain("Shift complete.");
    expect(html).toContain("<b>11</b> calls made (8 GO, 3 ABORT)");
    expect(html).toContain("<b>0</b> procedure citations");
    expect(html).toContain("HAMILTON makes these calls for AI agents without anyone at the desk.");
  });

  it("lines up what the player did with what HAMILTON does, in the five rows from the handoff", () => {
    const html = end(finished());
    expect(html).toContain("Looked up the alarm in the rulebook, 1 time");
    expect(html).toContain("Every alarm carries its plain meaning and what to do.");
    expect(html).toContain("Filed GO, safe to continue, 8 times");
    expect(html).toContain("Alarm level \u201cnoted\u201d or \u201crecovered\u201d");
    expect(html).toContain("Filed ABORT, stop and get help, 3 times");
    expect(html).toContain("Alarm level \u201cstopped\u201d");
    expect(html).toContain("Keyed the program back in after a restart, in ");
    expect(html).toContain("A crashed agent asks \u201cwhere was I?\u201d and resumes from its save point.");
    expect(html).toContain("Checked how soon the alarm repeated");
  });

  it("says plainly that the repeat row is a stretch HAMILTON does not do yet", () => {
    const html = end(finished());
    expect(html).toContain("Stretch, not built yet");
    expect(html).toContain('class="stretch"');
  });

  it("has a real link to the replay, and uses the configured address", () => {
    expect(end(finished())).toContain('href="http://localhost:5173/?replay=./recordings/app2-demo.json"');
    expect(end(finished(), "https://example.test/hamilton/?replay=./r.json")).toContain('href="https://example.test/hamilton/?replay=./r.json"');
    expect(end(finished())).toContain("NOW WATCH HAMILTON DO IT");
  });

  it("is honest when the player never finished the restart", () => {
    const actions: Action[] = [{ type: "START", at: 0 }];
    let at = 0;
    SHIFT_01.records.slice(0, 8).forEach((_, i) => {
      at += 5;
      actions.push({ type: "SELECT", verdict: evaluate(SHIFT_01, i).supported, at }, { type: "SIGN", at: at + 1 });
    });
    // Run out the clock inside the restart.
    actions.push({ type: "TICK", at: at + 700 });
    const st = play(SHIFT_01, actions);
    expect(st.endedBy).toBe("fuel");
    const html = end(st);
    expect(html).toContain("Out of propellant. Shift ended.");
    expect(html).toContain("Reached a restart but did not finish re-entering the program");
    expect(html).toContain("<b>8</b> calls made");
  });

  it("shows citations in the log when the player got calls wrong", () => {
    const st = finished({ allGo: true });
    const html = end(st);
    expect(st.citations.length).toBeGreaterThan(0);
    expect(html).toContain("Citation 1:");
    expect(html).toContain("cited (the rules supported ABORT)");
  });
});

describe("the DSKY alarm readout", () => {
  const html = renderToString(<Grid shift={SHIFT_01} state={fresh} sound={false} onSound={noop} onOpen={noop} onClose={noop} onCheck={noop} onFinding={noop} />);
  it("covers the record with the PROG light until the player keys VERB 05 NOUN 09 ENTR", () => {
    expect(html).toContain("The PROG light is on. An alarm came in.");
    expect(html).toContain("VERB 0 5");
    expect(html).toContain("lamp lamp-yellow on\">PROG");
    expect(html).not.toContain("01202");
    expect(html).not.toContain("EXECUTIVE OVERFLOW");
    expect(html).not.toContain("RUN CHECK");
  });
  it("shows the code in register 1 once read", () => {
    expect(grid(started)).toContain('class="seg-reg">01202');
  });
  it("keeps GO and ABORT disabled until the alarm is read", () => {
    const b = renderToString(<Bottom shift={SHIFT_01} state={fresh} onSelect={noop} onSign={noop} />);
    expect(b).toContain("READ THE ALARM FIRST");
    expect((b.match(/class="seg-btn[^"]*"[^>]*disabled=""/g) ?? []).length).toBe(2);
  });
});
