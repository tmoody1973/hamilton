import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { initialState, reduce, type Action, type DeskState } from "../desk/desk.js";
import type { Shift } from "../desk/types.js";

type Input = Action extends infer A ? (A extends { at: number } ? Omit<A, "at"> : never) : never;

/**
 * Runs the pure desk reducer in the browser. This is the only place real time is read:
 * each input is stamped with seconds of play since the shift started.
 * `?freeze` stops the clock (for screenshots).
 */
export function useDesk(shift: Shift, opts: { paused?: boolean } = {}): { state: DeskState; send: (a: Input) => void } {
  const [state, setState] = useState<DeskState>(() => initialState(shift));
  const t0 = useRef<number | null>(null);
  const frozen = useMemo(() => !!opts.paused || new URLSearchParams(location.search).has("freeze"), [opts.paused]);

  const at = useCallback((): number => {
    if (t0.current === null) return 0;
    return (performance.now() - t0.current) / 1000;
  }, []);

  const send = useCallback(
    (a: Input) => {
      if (a.type === "START") t0.current = performance.now();
      setState((s) => reduce(shift, s, { ...a, at: a.type === "START" ? 0 : at() } as Action));
    },
    [shift, at],
  );

  useEffect(() => {
    if (frozen) return;
    const id = setInterval(() => setState((s) => (s.phase === "review" ? reduce(shift, s, { type: "TICK", at: at() }) : s)), 250);
    return () => clearInterval(id);
  }, [shift, at, frozen]);

  return { state, send };
}
