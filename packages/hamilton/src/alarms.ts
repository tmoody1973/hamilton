// Plain-English alarm sentences. Rule: .kiro/steering/plain-english.md
// Each sentence says what HAMILTON did and whether it is safe to keep going.

export function sentence1202(args: {
  urgentTitle: string;
  victimTitle: string;
  agent: string;
}): string {
  return `All agents busy. "${args.urgentTitle}" arrived. ${args.agent} will pause "${args.victimTitle}" (progress saved) to take it. Safe to keep going.`;
}

export function sentence1202Waiting(args: { title: string }): string {
  return `All agents busy. "${args.title}" must wait its turn, because nothing running is less important. Nothing is lost. Safe to keep going.`;
}
export function sentence1107(args: { title: string; resumeStepName: string | null }): string {
  const from = args.resumeStepName
    ? `the last good save point ("${args.resumeStepName}")`
    : "the beginning";
  return `A saved checkpoint for "${args.title}" could not be trusted. It restarts from ${from}. Safe to keep going.`;
}

export function sentence1105(args: { agent: string }): string {
  return `${args.agent} was told "too many requests". It gets no new work until it checks in again. Safe to keep going.`;
}
