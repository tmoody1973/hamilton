// A recorded run, so the dashboard can replay it with no server and no login.
import type { Alarm, LogEntry, Mode, Priority, Status } from "./types.js";

export interface FrameTask {
  id: string;
  title: string;
  priority: Priority;
  status: Status;
  owner: string | null;
  lastOwner: string | null;
  reservedFor: string | null;
  /** Name of the latest save point, if any. */
  saved: string | null;
}

export interface FrameAgent {
  name: string;
  lastCheckIn: number;
  rateLimitedUntil: number | null;
}

export interface Frame {
  tick: number;
  now: number;
  tasks: FrameTask[];
  agents: FrameAgent[];
}

export interface RunRecording {
  mode: Mode;
  capacity: number;
  frames: Frame[];
  alarms: Alarm[];
  log: LogEntry[];
}

export interface Recording {
  name: string;
  description: string;
  tickMs: number;
  runs: { on: RunRecording; off: RunRecording };
}
