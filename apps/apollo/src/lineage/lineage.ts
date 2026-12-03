// Where each HAMILTON rule comes from: the 1969 line, word for word, next to the HAMILTON rule it became.
// Every line here was opened in reference/apollo-11/Luminary099 and is checked by lineage.test.ts,
// which fails if a quote and the file ever disagree. Tabs are kept as they are in the source.

export interface ApolloLine {
  n: number;
  text: string;
}

export interface LineageRow {
  id: string;
  /** The HAMILTON rule, short. */
  rule: string;
  file: string;
  lines: ApolloLine[];
  /** What the 1969 lines do, in plain English. */
  then: string;
  /** What HAMILTON does, in plain English. */
  now: string;
  /** Where in HAMILTON's code. */
  where: string;
}

export const APOLLO_REPO = "https://github.com/chrislgarry/Apollo-11/blob/master/Luminary099";

export const githubLink = (r: LineageRow): string => {
  const first = r.lines[0]!.n;
  const last = r.lines[r.lines.length - 1]!.n;
  return `${APOLLO_REPO}/${r.file}#L${first}${last !== first ? `-L${last}` : ""}`;
};

export const LINEAGE: LineageRow[] = [
  {
    id: "check-in",
    rule: "Switch work only at a check-in",
    file: "INTERPRETER.agc",
    lines: [
      { n: 81, text: "\t\tCCS\tNEWJOB\t\t\t# SEE IF A JOB OF HIGHER PRIORITY IS" },
      { n: 82, text: "\t\tTCF\tCHANG2\t\t\t# PRESENT, AND IF SO, CHANGE JOBS." },
    ],
    then: "A 1969 job didn't get stopped from outside. At set points in its own code it asked whether more important work was waiting, and changed jobs only there.",
    now: "An agent hears \"save your work and switch\" only in HAMILTON's answer when it checks in. HAMILTON never stops an agent from outside.",
    where: "packages/hamilton/src/hamilton.ts: saveProgress and urgent",
  },
  {
    id: "mid-step",
    rule: "Never switch in the middle of a step",
    file: "R30.agc",
    lines: [
      { n: 285, text: "\t\tVLOAD\tGOTO\t\t# HOLDS OFF CCS NEWJOB BETWEEN RN AND" },
      { n: 286, text: "\t\t\tRN\t\t#   VN FETCH SO RN , VN ARE FROM SAME" },
      { n: 287, text: "\t\t\tNEXTLINE\t#   STATE VECTOR UPDATE." },
    ],
    then: "Here the code skips its check on purpose, so the position and velocity it reads come from the same update. A switch in between would mix old and new.",
    now: "A step finishes and is saved before any switch, so a task never resumes from half a step.",
    where: "packages/hamilton/src/hamilton.ts: saveProgress",
  },
  {
    id: "pause",
    rule: "Pause less important work for more important work",
    file: "EXECUTIVE.agc",
    lines: [
      { n: 70, text: "# TO SUSPEND A BASIC JOB SO A HIGHER PRIORITY JOB MAY BE SERVICED:" },
      { n: 72, text: "CHANG1\t\tLXCH\tQ" },
    ],
    then: "The Executive could set a job aside so a more important one ran first, then pick it up again later.",
    now: "When urgent work arrives and every agent is busy, the least important running task is paused with its progress saved, and resumes later from its last saved step.",
    where: "packages/hamilton/src/hamilton.ts: shed",
  },
  {
    id: "1202",
    rule: "Alarm 1202 when every slot is full",
    file: "EXECUTIVE.agc",
    lines: [
      { n: 207, text: "\t\tTC\tBAILOUT1\t# NO CORE SETS AVAILABLE." },
      { n: 208, text: "\t\tOCT\t1202" },
    ],
    then: "When a new job found no free slot (\"core set\"), the computer raised alarm 1202. This is the alarm the Apollo 11 crew saw during the landing.",
    now: "When urgent work arrives and every agent is busy, HAMILTON raises 1202 and says in plain English what it paused, or that the new task waits its turn.",
    where: "packages/hamilton/src/hamilton.ts: shed",
  },
  {
    id: "save-point",
    rule: "Record progress so a restart resumes, not repeats",
    file: "PHASE_TABLE_MAINTENANCE.agc",
    lines: [
      { n: 84, text: "# PHASCHNG IS THE MAIN WAY OF MAKING PHASE CHANGES FOR RESTARTS.  THERE ARE THREE FORMS OF PHASCHNG, KNOWN AS TYPE" },
      { n: 85, text: "# A, TYPE B, AND TYPE C.  THEY ARE ALL CALLED AS FOLLOWS, WHERE OCT XXXXX CONTAINS THE PHASE INFORMATION," },
      { n: 86, text: "#\t\tTC\tPHASCHNG" },
    ],
    then: "Programs recorded which phase they had reached, so after a restart each one picked up at its recorded phase instead of starting over.",
    now: "Agents save each finished step. After a crash, where_was_i hands back the task and its finished steps, which are never run again. start_step records an outside action, like a refund, before it happens.",
    where: "packages/hamilton/src/hamilton.ts: saveProgress, whereWasI and startStep",
  },
  {
    id: "1107",
    rule: "Don't trust a damaged save point (alarm 1107)",
    file: "FRESH_START_AND_RESTART.agc",
    lines: [
      { n: 347, text: "PTBAD\t\tTC\tALARM\t\t# SET ALARM TO SHOW PHASE TABLE FAILURE." },
      { n: 348, text: "\t\tOCT\t1107" },
    ],
    then: "If the recorded phases didn't agree with each other, the computer raised 1107 and didn't trust them.",
    now: "A damaged save point is never resumed from. HAMILTON goes back to the last good one and raises 1107.",
    where: "packages/hamilton/src/hamilton.ts: the 1107 check before a resume",
  },
];

/** What HAMILTON does not copy, said next to the lineage so nobody reads more into it. */
export const LINEAGE_CAVEAT =
  "Apollo also had hardware interrupts and timed tasks that could run between a job's check-ins (WAITLIST.agc lines 39-40: a program \"CALLED A TASK\" set to begin a number of centiseconds later, started by a timer interrupt). HAMILTON has neither. A long step runs to its end before an urgent task starts.";

/** The caveat's own citation, checked by the test like the rows. */
export const CAVEAT_LINES: { file: string; lines: ApolloLine[] } = {
  file: "WAITLIST.agc",
  lines: [
    { n: 39, text: "#\tPART OF A SECTION OF PROGRAMS -- WAITLIST, TASKOVER, T3RUPT, USED TO CALL A PROGRAM (CALLED A TASK)," },
    { n: 40, text: "#\tWHICH IS TO BEGIN IN C(A) CENTISECONDS.  WAITLIST UPDATES TIME3, LST1, AND LST2.  THE MEANING OF THESE LISTS" },
  ],
};
