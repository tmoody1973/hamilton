export function fmtClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export const fmtNumber = (n: number): string => n.toLocaleString("en-US");
export const fmtSigned = (n: number): string => (n < 0 ? `\u2212${Math.abs(n)}` : String(n));
