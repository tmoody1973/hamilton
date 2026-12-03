import type { DeskState } from "../desk/desk.js";
import type { Key } from "../desk/keypad.js";
import type { CheckName, Finding, Shift, Verdict } from "../desk/types.js";
import { AlarmRecord, Checks, FindingSelect, Instruments, Notes, Rulebook } from "./Panels.js";
import { RestartScreen } from "./Restart.js";
import { STEPS } from "../desk/plain.js";

export interface GridProps {
  shift: Shift;
  state: DeskState;
  sound: boolean;
  onSound: () => void;
  onOpen: (tab?: "sheet" | "bulletins") => void;
  bookTab?: "sheet" | "bulletins";
  onKey?: (k: Key) => void;
  onClose: () => void;
  onCheck: (n: CheckName) => void;
  onFinding: (f: Finding | null) => void;
  onSelect?: (v: Verdict | null) => void;
}

/** The three-column desk. While the rulebook is open it replaces the review desk and notes, so the evidence is not on the page at all. */
export function Grid(p: GridProps) {
  const { shift, state } = p;
  const record = shift.records[state.index]!;
  return (
    <div className="grid">
      <Instruments shift={shift} state={state} sound={p.sound} onSound={p.onSound} onKey={p.onKey} />
      {state.rulebookOpen ? (
        <div className="book-wrap"><Rulebook shift={shift} state={state} onClose={p.onClose} initialTab={p.bookTab} /></div>
      ) : (
        <>
          <section className="desk-center" id="review-desk" tabIndex={-1} aria-label="Review desk">
            <p className="panel-title row"><span>02 / REVIEW DESK</span><span>CASE {String(state.index + 1).padStart(2, "0")} · ONE DECISION AT A TIME</span></p>
            {state.restart ? (
              <RestartScreen shift={shift} state={state} onKey={p.onKey ?? (() => {})} />
            ) : (
              <>
                <div aria-live="polite"><AlarmRecord shift={shift} state={state} /></div>
                {state.readout.stage === "shown" && (
                  <>
                    <Checks record={record} state={state} cost={shift.checkCost} onCheck={p.onCheck} />
                    <FindingSelect value={state.finding} onChange={p.onFinding} />
                  </>
                )}
                <p className="row steps"><span>{STEPS}</span><span>FUEL KEEPS DRAINING.</span></p>
              </>
            )}
          </section>
          <Notes shift={shift} state={state} onOpen={p.onOpen} />
        </>
      )}
    </div>
  );
}
