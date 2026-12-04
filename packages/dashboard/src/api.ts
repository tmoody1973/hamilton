import { useEffect, useRef, useState } from "react";
import type { Board, Recording } from "hamilton";
import { viewFromBoard, viewFromFrame, type View } from "./model.js";

const params = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
/** Where the live HAMILTON is. Set VITE_API_URL when building for a hosted service; ?api= overrides it. */
export const API: string =
  params.get("api") ?? ((import.meta.env?.VITE_API_URL as string | undefined) || "http://127.0.0.1:4141");

/** True when the live HAMILTON is on another machine. */
export function isRemote(api: string): boolean {
  try {
    const h = new URL(api).hostname;
    return !["127.0.0.1", "localhost", "::1", "[::1]"].includes(h);
  } catch {
    return false;
  }
}
export const IS_REMOTE = isRemote(API);

/**
 * The write token, for people who run the demo (not for visitors). It comes in the URL fragment,
 * `#token=...`, because a fragment is never sent to any server or written to a log. It is kept in
 * memory only and removed from the address bar at once.
 */
export function extractToken(hash: string): string | null {
  const m = /(?:^#|&)token=([^&]+)/.exec(hash);
  return m ? decodeURIComponent(m[1]!) : null;
}
export const TOKEN: string | null = (() => {
  if (typeof location === "undefined") return null;
  const t = extractToken(location.hash);
  if (t) history.replaceState(null, "", location.pathname + location.search);
  return t;
})();

/** SimSup's attack buttons change the board, so a visitor to a hosted demo does not see them. */
export const showSimSup = (remote: boolean, token: string | null): boolean => !remote || !!token;
export const REPLAY_URL = params.get("replay") ?? "./recordings/app2-demo.json";
export const FORCE_REPLAY = params.has("replay");
/** ?frame=N starts the replay paused at tick N. ?run=off starts with HAMILTON off. */
const START_FRAME = params.has("frame") ? Math.max(0, Number(params.get("frame")) || 0) : null;
const START_RUN: "on" | "off" = params.get("run") === "off" ? "off" : "on";

/**
 * Whether the board should look for a live HAMILTON at all. A page on the public site must not reach
 * into the visitor's own computer (Chrome asks for "local network access", and an https page can't
 * read a plain-http service anyway), so it only looks for a local HAMILTON when the page itself is local.
 */
export function shouldProbe(pageUrl: string, api: string): boolean {
  try {
    const page = new URL(pageUrl);
    const target = new URL(api);
    if (page.protocol === "https:" && target.protocol === "http:") return false;
    if (!isRemote(api) && isRemote(page.href)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function probe(timeoutMs = 1500): Promise<boolean> {
  if (typeof location !== "undefined" && !shouldProbe(location.href, API)) return false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`${API}/health`, { signal: ctrl.signal });
    return r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function post(path: string, body: unknown): Promise<{ ok: boolean; message: string }> {
  try {
    const r = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}) },
      body: JSON.stringify(body),
    });
    const j = (await r.json()) as { ok?: boolean; message?: string; reason?: string };
    if (r.status === 401) return { ok: false, message: "This changes the board, so it needs the write token." };
    return { ok: r.ok && j.ok !== false, message: j.message ?? j.reason ?? (r.ok ? "Done." : "Something went wrong.") };
  } catch {
    return { ok: false, message: "Could not reach HAMILTON." };
  }
}

/** Live board over server-sent events. */
export function useLiveView(enabled: boolean): { view: View | null; connected: boolean } {
  const [view, setView] = useState<View | null>(null);
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const es = new EventSource(`${API}/events`);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (m) => {
      const e = JSON.parse(m.data) as { type: string; board?: Board };
      if (e.type === "board" && e.board) setView(viewFromBoard(e.board));
    };
    return () => es.close();
  }, [enabled]);
  return { view, connected };
}

export interface Replay {
  rec: Recording | null;
  error: string | null;
  which: "on" | "off";
  setWhich: (w: "on" | "off") => void;
  index: number;
  setIndex: (i: number) => void;
  playing: boolean;
  setPlaying: (p: boolean) => void;
  view: View | null;
  /** The other run at the same moment, for the Without/With comparison. */
  other: View | null;
  total: number;
}

export function useReplay(enabled: boolean, url: string): Replay {
  const [rec, setRec] = useState<Recording | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [which, setWhich] = useState<"on" | "off">(START_RUN);
  const [index, setIndex] = useState(START_FRAME ?? 0);
  const [playing, setPlaying] = useState(START_FRAME === null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j: Recording) => setRec(j))
      .catch((e: Error) => setError(`Could not load the recording (${e.message}).`));
  }, [enabled, url]);

  const total = rec ? rec.runs[which].frames.length : 0;
  useEffect(() => {
    if (!playing || !rec) return;
    timer.current = setInterval(() => {
      setIndex((i) => {
        if (i >= total - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 350);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, rec, total]);

  const otherKey = which === "on" ? "off" : "on";
  return {
    rec,
    error,
    which,
    setWhich,
    index,
    setIndex,
    playing,
    setPlaying,
    view: rec ? viewFromFrame(rec.runs[which], index) : null,
    other: rec ? viewFromFrame(rec.runs[otherKey], index) : null,
    total,
  };
}
