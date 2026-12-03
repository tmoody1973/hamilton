# HAMILTON: could it be a real product?

Research notes for Tarik. Written Dec 2026 from pages I opened (numbered at the end). Anything I could not check says "not verified". Docs change often, so re-check before quoting any of this publicly.

## Summary

- The pieces exist elsewhere. Durable-execution tools (Temporal, Restate, Inngest, DBOS) and agent frameworks (LangGraph, CrewAI, Microsoft Agent Framework) already save progress and resume after crashes. Several already order queued work by priority. [4][5][6][7][8][2][14][13]
- I found no tool that combines all of these: pause a running agent task for urgent work, save its progress, and do it over MCP with no rewrite. That does not prove none exists. My searches were shallow.
- The closest thing I found is rhizome-mcp (crash-safe task claims, checkpoints, idempotency keys, over MCP). It has no preemption that I could see. [20]
- The need is real in general (agents fail a lot, APIs rate-limit, side effects double). The evidence that *preemption* is the missing piece is thin. I found no study that measures it. [1][23][24]
- Verdict: a useful small tool for teams already running several agents against one budget, and a likely niche. If a big framework adds priority and pausing, it becomes a feature. Details in Verdict.

## What HAMILTON is and is not

**Is.** A small MCP server that agents check in with. Four tools: `next_task`, `save_progress`, `where_was_i`, `report_overload`. Three priorities: critical, normal, can_wait. When every agent is busy and more important work arrives, the least important running task is paused with progress saved (alarm "1202"). The board lives in SQLite and survives restarts. A `start_step` record with an idempotency key is being added. It is packaged as a Kiro Crew app and was inspired by the Apollo 11 guidance computer.

**Is not.**
- Not a framework. Agents are not rewritten into it.
- Not durable execution like Temporal. It does not replay code.
- Not forceful. Pausing happens only at check-ins, so a long step delays the switch.
- Idempotency keys only help if the outside service honors them (Stripe does for POST requests [25]; many services do not).
- Single-node SQLite.
- Tested only with Kiro IDE and Kiro Crew.

## The landscape

"Rewrite?" means: do you have to write your agent inside the tool's SDK or model. "Not verified" means the pages I opened did not say.

| Tool | Priority | Pauses *running* work | Crash resume, skips done steps | Idempotency | Rewrite? |
|---|---|---|---|---|---|
| Temporal | Yes. Levels 1–5 order queued tasks [8] | Not verified. Docs describe dispatch order only [8] | Retries; heartbeat details let an activity continue where it left off [9]. Fuller replay: not verified from pages I opened | Recommends idempotent activities [9] | Yes (Workflows/Activities; AI cookbook shows agent loops, MCP, human approval) [10] |
| Restate | "Planned next" (concurrency limits exist today) [4] | No | Yes. Journal replay skips finished steps [4] | Yes. Idempotency-key header dedups requests [4] | Yes (SDK in services) |
| Inngest | Yes. Moves queued runs ahead; "does not interrupt a step that is already executing" [6] | No (stated) [6] | Not verified | Not verified | Yes (functions and steps) |
| DBOS | Yes. Lower number dequeues first [7] | Not verified | Not verified from the page I opened | Deduplication IDs for enqueue [7] | Yes (workflows) |
| LangGraph | Not found | No. `interrupt()` pauses for human input, not for other work [3] | Yes. Checkpointers, resume by thread id [2][3] | Not verified | Yes (graph) |
| CrewAI Flows | Not verified | Not verified | `@persist` saves flow state across restarts [14] | Not verified | Yes |
| Microsoft Agent Framework | Not verified | Not verified | Checkpoints at end of each superstep; resume later [13] | Not verified | Yes (workflows) |
| AutoGen | Not verified | Not verified | Manual `save_state` / `load_state` [15] | Not verified | Yes |
| OpenAI Agents SDK | Not verified | Not verified | Sessions, human-in-the-loop, resumable state listed [11]; Temporal cookbook shows a durable version [10] | Not verified | Yes |
| Kiro Crew | Mostly arrival order; two-level session-start order (person waiting first). My own earlier check, not re-run [crew-check] | No sign of it [crew-check] | Marketing page says work resumes after restart [17]; durable queues per my earlier check [crew-check] | Claims to avoid re-dispatching unknown side effects [crew-check] | No (HAMILTON is an add-on) |
| agent-scheduler (MCP) | Yes. Low/Normal/High [19] | Not found | Retries, dead-letter queue; no step checkpoints found [19] | Not found | No (MCP) |
| rhizome-mcp (MCP) | Sort by priority in CLI [20]; no preemption found | No | Yes. Expiring leases, checkpoints a new session resumes from [20] | Yes. "Replay-safe idempotency keys" [20] | No (MCP) |
| agent-delegation-mcp (MCP) | "Supports priority queuing" (one line) [22] | Not verified | Not verified | Not verified | No (MCP) |

Notes:
- **Priority is common; preemption is not.** Inngest says plainly that priority will not interrupt a running step [6]. Temporal's text is about dispatch order [8]. I did not find any of them pausing running work for urgent work. "Not verified" is not "does not".
- **Restate's page says priorities are planned** [4]. That is the clearest sign a framework vendor is heading toward this space.
- **Kiro Crew** results come from `docs/crew-check.md`, dated Dec 2, 2026, which notes Crew was not installed and nothing was tried. I have not re-opened those sources.
- Two other MCP repos came up in search (a messaging tool also named Rhizome [21], and a min-heap scheduler skill [18]). I did not read them closely. I did not find "Concurrent Agent MCP". The GitHub search for "mcp agent coordination checkpoint preempt" returned zero repositories [26], which says something about the search terms, not the world.

## Is the core idea new?

Narrow answer: I found nothing that does "cooperative preemption over MCP, no agent rewrite" as a whole.

Broken into parts, each part exists:
- Priority queues over MCP: agent-scheduler [19].
- Checkpoints and crash handoff over MCP: rhizome-mcp [20].
- Priority in durable engines: Temporal, Inngest, DBOS [6][7][8].
- Skip finished steps after a crash: Restate, LangGraph and others [2][4].

What I did not see is the combination, plus the move where the scheduler tells a running agent "save your work and switch to Task N." That is the real difference. It may be new, or it may be new only because few people want it. Scope of my search: GitHub repository search through its API, a few project READMEs, vendor docs. I did not search the MCP registry, Hacker News, papers, or closed-source products.

## Evidence the problem is real

- **Multi-agent systems fail often, but mostly for other reasons.** The MAST paper annotated 1,600+ traces from 7 frameworks and found 14 failure modes in 3 groups: system design, agents misaligned with each other, and weak task checking [1]. Its list includes "loss of conversation history" and "conversation reset" [1]. Those are close cousins of lost progress. The failures it lists are mostly about agent behavior, not crashes or overload. So it supports "agents break" and does not directly support "preemption fixes it." I did not find a failure percentage I could quote.
- **The double-side-effect window is documented.** Temporal says activities should be idempotent so retries do not duplicate effects, and notes each retry restarts from initial state unless the code checkpoints [9]. Restate's example is a retry that must not repeat a payment [4]. Stripe documents idempotency keys for safe retry after connection errors [25]. This is the crash-between-effect-and-checkpoint case HAMILTON's `start_step` targets. I found no published rate for how often it happens to agents.
- **Rate limits are real and shape agent behavior.** Both big model APIs return 429 and send a wait hint [23][24]. Anthropic describes ramp limits: a sharp jump in usage can trigger 429 even under the stated limits [24]. OpenAI says failed requests still count against the per-minute limit, so blind resending does not work [23]. Both say to follow the retry hint. This supports `report_overload`. It does not show agents need a *shared* scheduler.
- **Cost of repeated work.** Restate's docs say agent calls "translate directly into model or API spend" and offer concurrency caps for that reason [4]. I have no measured figure for money wasted by re-running steps. Not verified.

## Use cases

Fit rating is my judgment, not tested.

| # | Use case | Urgent vs routine | What a crash can double | Fit |
|---|---|---|---|---|
| 1 | Support desk (the demo) | Outage/angry customer vs. FAQ replies | Duplicate refund, duplicate reply | Strong |
| 2 | On-call incident response | Active outage triage vs. ticket cleanup | Duplicate page, duplicate rollback | Strong |
| 3 | CI/CD and release agents | Hotfix release vs. dependency bumps | Duplicate tag, double deploy | Strong |
| 4 | Security patching | Actively exploited flaw vs. routine updates | Patch applied twice, repeated restarts | Moderate |
| 5 | Overnight coding/research agent teams | Fix a failing build vs. long refactor | Repeated token spend, duplicate commits | Strong |
| 6 | Outbound email/sales/marketing | Reply to a hot lead vs. bulk campaign | Same email sent twice | Moderate |
| 7 | E-commerce orders and refunds | Refund dispute vs. catalog tidying | Double refund, double shipment | Moderate |
| 8 | Document processing (invoices, claims) | Time-limited claim vs. backlog | Duplicate payout or record | Moderate |
| 9 | Data pipeline/ETL agents | Broken feed vs. scheduled backfill | Duplicate rows, repeated loads | Moderate |
| 10 | Infrastructure changes (Terraform) | Production fix vs. cleanup | Half-applied change | Weak |
| 11 | Content moderation queues | Safety-critical report vs. spam | Duplicate action on an account | Moderate |
| 12 | Trading / billing reconciliation | Failing settlement vs. routine match | Double charge or trade | Weak |
| 13 | Healthcare scheduling | Urgent appointment vs. routine | Double-booked slot | Weak |

**Top four, in plain terms.**

*1. Support desk.* The user is a small support team running several agents. Urgent tickets must jump ahead. A crash mid-refund is the scary part. HAMILTON fits because work is short, steps are clear, and checking in between steps is natural. Weakness: a customer-service tool like this needs the refund API to honor idempotency keys, or the doubled-refund risk stays.

*2. On-call incident response.* The user is an engineering team with agents that triage alerts, write post-mortems and tidy tickets. When a real outage lands, the post-mortem agent should stop and help. The urgent-versus-routine split is clear. Crash cost is a duplicate page or a repeated rollback command. Fit is strong if steps are short. A long diagnosis step delays the switch, which hurts most here.

*3. CI/CD and release agents.* A hotfix should pre-empt a routine dependency update. Side effects are tags, deploys and release notes, and most of those can be checked before repeating (does tag v1.2.3 exist?). That makes `where_was_i` useful even without idempotency keys.

*5. Overnight coding and research teams.* The best match to what HAMILTON was tested on: Kiro agents working a backlog, with git commits as save points. Pain is wasted tokens and lost hours, not money moved. Lower stakes also means failures are forgivable, which fits a young tool.

**Why the weak ones are weak.**
- *Terraform:* a crash can leave a half-applied change. Terraform already keeps its own state and locks, and agents should not skip its plan/apply discipline. A scheduler adds little and could add risk.
- *Trading and billing reconciliation:* needs real transactions with guaranteed outcomes. "Cooperative, best-effort, single-node" is the wrong promise there.
- *Healthcare scheduling:* compliance, audit and privacy rules dominate. A small unaudited SQLite tool would not pass review. I did not research the specific regulations.

## What it would take to be a product

**Who might adopt.** Solo developers running several coding agents (tiny but easy to reach). Small teams with a shared agent budget. Platform teams that want one place to see agent work. I found no evidence of anyone paying for this today. Not verified.

**Open source or hosted.** Open source first is the realistic path. The MCP competitors I saw are all open source and mostly free (MIT or Apache) [19][20][22]. Hosted makes sense only after teams need shared storage and login.

**Needed for production.** (My list, not from a source.)
1. Login and access control. rhizome-mcp itself says its local HTTP mode has no auth [20], so this is a gap across the category.
2. Storage beyond one SQLite file (Postgres or similar) and a way to run more than one copy.
3. Observability: logs, metrics, alerts, an audit trail. The dashboard is a start.
4. SDKs or thin wrappers for common agent code, beyond raw MCP tool calls.
5. Tests with non-Kiro agents (Claude Code, Codex, Cursor, others) and with different models. Today the only evidence is Kiro.
6. A written guide on which side effects need idempotency keys, and what to do when the service does not honor them.
7. Proof it works: a published benchmark showing urgent-task latency and repeated-work savings, with and without HAMILTON.

## Risks

- **Vendors add it.** Restate lists priorities as planned [4]. Temporal, Inngest and DBOS already have priority [6][7][8]. Preemption of running work is the missing piece, and a vendor could add it. HAMILTON's gap is "no rewrite," which a framework has less reason to offer.
- **Cooperation.** If an agent ignores the "save and switch" message or runs a 20-minute step, nothing forces it. Depends on prompts and model behavior. I have no data on how often agents comply. Not verified.
- **Kiro dependence.** Tested only on Kiro. Kiro Crew is moving on queues and recovery [crew-check]. Crew may absorb the ideas.
- **Trust.** A scheduler that loses or double-runs work once will lose users. The honest promise is narrow: saved progress is not lost, urgent work goes first. Overclaiming "exactly once" would be a mistake. Even Stripe's key store prunes keys after 24 hours for API v1 [25].
- **Crowded MCP space.** Several MCP task tools appeared in a quick search [18][19][20][22]. Most have few stars. I did not check how many people actually use any of them.

## Verdict

HAMILTON is a useful small tool for a specific person: someone running several AI agents on one budget who wants urgent work first and no lost progress, without rewriting agents into a framework. Everything it does exists in parts elsewhere. Its own contribution is the combination over MCP and the "save your work and switch" step. That is a niche, and a real one, but not yet a proven market. If Temporal-class tools or the agent frameworks add priority plus pausing at check-ins, it turns into a feature they absorb. Evidence that would raise my view: three or more non-Kiro agent setups running it with measured gains; a user study showing agents reliably obey the switch message; people with real urgent-versus-routine backlogs asking for it. Evidence that would lower it: a vendor shipping preemption, or finding that agents ignore the switch message in practice.

## Not verified

- Whether any MCP server already does cooperative preemption (searches were shallow).
- Preemption, crash-resume and idempotency details for Temporal, Inngest, DBOS, CrewAI, Microsoft Agent Framework, AutoGen, OpenAI Agents SDK beyond what is quoted above.
- Kiro Crew priority and recovery behavior (secondhand from `docs/crew-check.md`; Crew not tried).
- MAST failure percentages; any figure for money lost to repeated agent work; how often agents ignore a "switch tasks" message.
- Whether anyone would pay.

## Sources

Pages I opened. Where a page redirected, I opened the new address.

1. https://arxiv.org/abs/2503.13657 (MAST, "Why Do Multi-Agent LLM Systems Fail?")
2. https://docs.langchain.com/oss/python/langgraph/persistence
3. https://docs.langchain.com/oss/python/langgraph/interrupts
4. https://docs.restate.dev/foundations/key-concepts
5. https://www.inngest.com/docs/guides/concurrency
6. https://www.inngest.com/docs/guides/priority
7. https://docs.dbos.dev/python/tutorials/queue-tutorial
8. https://docs.temporal.io/develop/task-queue-priority-fairness
9. https://docs.temporal.io/activities
10. https://docs.temporal.io/ai-cookbook
11. https://openai.github.io/openai-agents-python/
12. https://learn.microsoft.com/en-us/agent-framework/overview/
13. https://learn.microsoft.com/en-us/agent-framework/workflows/checkpoints
14. https://docs.crewai.com/en/concepts/flows
15. https://microsoft.github.io/autogen/stable/user-guide/agentchat-user-guide/tutorial/state.html
16. https://kiro.dev/docs/
17. https://kiro.dev/crew
18. https://api.github.com/search/repositories?q=mcp+task+queue+agent+priority&per_page=10
19. https://raw.githubusercontent.com/nyx-builds/agent-scheduler/main/README.md
20. https://raw.githubusercontent.com/Odrin/rhizome-mcp/main/README.md
21. https://api.github.com/search/repositories?q=rhizome+mcp&per_page=5
22. https://raw.githubusercontent.com/CSOAI-ORG/agent-delegation-mcp/main/README.md
23. https://developers.openai.com/api/docs/guides/rate-limits
24. https://platform.claude.com/docs/en/api/rate-limits
25. https://docs.stripe.com/api/idempotent_requests
26. https://api.github.com/search/repositories?q=mcp+agent+coordination+checkpoint+preempt&per_page=10

Internal, not a URL: `docs/crew-check.md` in this repo (dated Dec 2, 2026). It cites Crew docs, a PR and source files that I did not re-open.

Note: [12] was opened for the overview only. The checkpoint claim comes from [13].
