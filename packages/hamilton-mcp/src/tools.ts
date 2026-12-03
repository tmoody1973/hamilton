// The five MCP tools. Descriptions are plain English because agents choose tools by reading them.
import type { Hamilton } from "hamilton";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

type Clock = () => number;
type Pending = { stepId: string; stepName: string; idempotencyKey: string; attempts: number } | null;
/** Said whenever a task comes back with a step that was started but never saved. */
const pendingNote = (p: Pending) =>
  p
    ? ` Careful: step "${p.stepName}" (${p.stepId}) was started but never saved, so it may already have taken effect. Before redoing it, call start_step again and use the same idempotency key ${p.idempotencyKey}, or check whether it already happened.`
    : "";

const text = (t: string, data?: unknown) => ({
  content: [
    { type: "text" as const, text: t },
    ...(data === undefined ? [] : [{ type: "text" as const, text: JSON.stringify(data) }]),
  ],
});

export function registerTools(server: McpServer, h: Hamilton, now: Clock): void {
  server.registerTool(
    "next_task",
    {
      title: "What should I work on next?",
      description:
        "Ask HAMILTON what to work on next. It returns the most important open task, or says there is nothing right now. If you already hold a task, it returns that task. Any steps listed as already done must be skipped. Every call also tells HAMILTON you are still alive.",
      inputSchema: { agent: z.string().min(1).describe("Your agent name, for example Agent A") },
    },
    ({ agent }) => {
      const r = h.nextTask(agent, now());
      if (r.kind === "none") return text(`Nothing for you right now. ${r.reason}`, r);
      const t = r.task;
      const done = r.completedSteps.length ? ` Already done, so skip: ${r.completedSteps.join(", ")}.` : "";
      const from = r.resumeFrom
        ? ` Last save point: "${r.resumeFrom.stepName}"${r.resumeFrom.commit ? ` (commit ${r.resumeFrom.commit})` : ""}.`
        : "";
      const paused = r.pausedTaskId ? ` Your earlier task ${r.pausedTaskId} was paused with its progress saved.` : "";
      return text(`Your task: Task ${t.id}, "${t.title}" (${t.priority.replace("_", " ")}).${done}${from}${paused}${pendingNote(t.pendingStep)}`, r);
    },
  );

  server.registerTool(
    "save_progress",
    {
      title: "Save my progress",
      description:
        "Save your progress after finishing a step, so that if you crash another session can continue from here without repeating the step. Commit your work first and pass the commit. Use the step id \"done\" when the whole task is finished.",
      inputSchema: {
        agent: z.string().min(1).describe("Your agent name"),
        task_id: z.string().min(1).describe("The id of the task you are working on"),
        step_id: z.string().min(1).describe("A short stable id for the step, for example tests-written. Use \"done\" when the task is finished."),
        step_name: z.string().describe("The step in plain words, for example Tests written"),
        git_commit: z.string().optional().describe("The git commit that holds this step's work"),
      },
    },
    ({ agent, task_id, step_id, step_name, git_commit }) => {
      const r = h.saveProgress(agent, task_id, { stepId: step_id, stepName: step_name, commit: git_commit ?? null }, now());
      if (!r.ok) return { ...text(`Not saved. ${r.reason}`, r), isError: true };
      return text(r.switchInstruction ? `saved. HAMILTON says: ${r.switchInstruction}.` : "saved", r);
    },
  );

  server.registerTool(
    "start_step",
    {
      title: "I'm about to do something outside the code",
      description:
        "Call this just before a step that changes something outside the code: a payment or refund, an email or message, a deploy, a ticket update. HAMILTON returns an idempotency key that stays the same if this step is ever retried. Pass it to the outside service (for example as Stripe's Idempotency-Key header) so a retry after a crash is ignored instead of done twice. Then call save_progress for the step when it is done. If HAMILTON says the step is already done, skip it.",
      inputSchema: {
        agent: z.string().min(1).describe("Your agent name"),
        task_id: z.string().min(1).describe("The id of the task you are working on"),
        step_id: z.string().min(1).describe("A short stable id for the step, for example refund-issued"),
        step_name: z.string().describe("The step in plain words, for example Refund issued"),
      },
    },
    ({ agent, task_id, step_id, step_name }) => {
      const r = h.startStep(agent, task_id, { stepId: step_id, stepName: step_name }, now());
      if (r.kind === "refused") return { ...text(`Not started. ${r.reason}`, r), isError: true };
      if (r.kind === "done") return text(`Step ${step_id} is already done and saved. Skip it.`, r);
      if (r.idempotencyKey === null) return text("Go. HAMILTON is off, so there is no idempotency key and no protection against a repeat.", r);
      return text(
        r.retry
          ? `Go, but this step was started before (this is attempt ${r.attempt}) and may already have taken effect. Use the SAME idempotency key ${r.idempotencyKey} so the outside service ignores a repeat, or check first. Then save_progress.`
          : `Go. Use idempotency key ${r.idempotencyKey} for the outside call, then call save_progress for this step.`,
        r,
      );
    },
  );
  server.registerTool(
    "where_was_i",
    {
      title: "I crashed, where was I?",
      description:
        "Call this first if you are starting a session and may have been working on something before. HAMILTON returns your task, your latest save point and the steps already done (skip them), or says to start fresh.",
      inputSchema: { agent: z.string().min(1).describe("Your agent name") },
    },
    ({ agent }) => {
      const r = h.whereWasI(agent, now());
      if (r.kind === "fresh") return text("Start fresh. You have no earlier task. Call next_task.", r);
      const done = r.completedSteps.length ? ` Already done, so skip: ${r.completedSteps.join(", ")}.` : " No steps are saved yet.";
      const sp = r.savePoint
        ? ` Latest save point: "${r.savePoint.stepName}"${r.savePoint.commit ? ` (commit ${r.savePoint.commit}), check it out and continue` : ""}.`
        : "";
      return text(`You were working on Task ${r.task.id}, "${r.task.title}".${done}${sp}${pendingNote(r.task.pendingStep)}`, r);
    },
  );

  server.registerTool(
    "report_overload",
    {
      title: "I'm overloaded",
      description:
        "Tell HAMILTON you are overloaded. If an AI service or tool refused you for sending too much too fast (\"too many requests\"), pass the reason rate_limit and HAMILTON will hold your new work briefly. Returns the alarm HAMILTON raised, if any.",
      inputSchema: {
        agent: z.string().min(1).describe("Your agent name"),
        note: z.string().default("").describe("A short note about what is wrong"),
        reason: z.enum(["rate_limit"]).optional().describe("Use rate_limit for a \"too many requests\" refusal"),
      },
    },
    ({ agent, note, reason }) => {
      const r = h.reportOverload(agent, note, reason ?? null, now());
      return text(r.alarm ? `Alarm ${r.alarm.display} (${r.alarm.level}): ${r.message} What to do: ${r.alarm.whatToDo}` : r.message, r);
    },
  );
}
