# Test 1: does the interrupt line reach the agent?

Throwaway spike. Nothing here ships.

**The question:** when HAMILTON's hook prints "save your work and switch to Task 13", does the Kiro agent actually see it?

Kiro's public docs say a command hook's output is added to the agent's context. Kiro's own hook tool lists output as reaching the model only for some triggers, and PostToolUse is not on that list. So this is unverified until we try it.

## Run it (about 10 minutes per surface)

1. Open **this folder** (`spikes/interrupt-test`) as its own workspace in a new Kiro session. It must be its own workspace so its `.kiro/hooks` load.
2. Ask the agent: `Create three text files, one at a time, each containing a different number.`
3. Watch the reply. Does the agent mention Task 13, or stop to save?
4. Open `interrupt-log.txt` in this folder. Each line is one time the hook ran, with what Kiro sent it.
5. Tell Claude what you saw. Repeat in each surface you plan to film: IDE, Kiro Crew, command-line tool.

## Route 2 (only if route 1 fails)

Rename `.kiro/hooks/interrupt-at-stop.json.disabled` to `interrupt-at-stop.json`, delete `interrupt-log.txt` and `.stop-fired`, and run the same prompt. The hook prints `{"decision":"block","reason":"..."}` once, which per Kiro's hook docs asks the agent for one more turn with that reason. If the agent keeps working after it says it is finished and mentions Task 13, route 2 works.

## Results so far (Dec 2, 2026)

| Surface | Route | Result | Evidence |
| --- | --- | --- | --- |
| Kiro Crew 0.14.1 | Route 1, workspace `PostToolUse` hook | **Fail (does not apply)**. The log stayed empty. Crew does not load a workspace's `.kiro/hooks`; its hooks live in `~/.kiro/crew/hooks.json`. Its docs also say `PostToolUse` output never reaches the model, only `AgentSpawn` and `UserPromptSubmit` output does. | kiro.dev/docs/crew/capabilities/hooks |
| Kiro Crew 0.14.1 | Route 2, `Stop` hook | **Not tested.** A hand-written `~/.kiro/crew/hooks.json` was not picked up (no log line). Crew's dashboard Hooks page is the supported way to add one. The temporary file was removed. | — |
| Kiro Crew 0.14.1 | Fallback: the instruction inside HAMILTON's tool answer | **Pass.** A real Crew agent (`hamilton-agent-a`), with a prompt that never mentioned urgent work, saved note 1. It read "Save your work and switch to Task t1-urgent" in the `save_progress` answer and called `next_task`. It did the urgent fix, then resumed its routine task, skipped the saved step and finished. No step ran twice. | Crew session `dashboard_chat-9-1796274931` |
| Kiro IDE | Route 1, workspace `PostToolUse` hook | **Partial.** Run by Tarik on Dec 3, 2026. The hook ran after all 3 file writes (`interrupt-log.txt` has 3 lines with the tool name, input and response; the session record shows `ContextualHookInvoked`, status completed, 3 times). But its printed message never reached the agent: "HAMILTON says" appears nowhere in the session record, and the agent's final reply only listed the files. This matches Kiro's hook tool (PostToolUse output does not reach the model), not the public docs. | Kiro session `sess_22d5a101…` and the pasted log |
| Kiro IDE | Route 2, `Stop` hook | **Pass.** Run by Tarik on Dec 3, 2026. The agent finished its files and tried to stop; the hook ran once (log line `[stop]`) and printed `{"decision":"block","reason":"HAMILTON says: save your work and switch to Task 13."}`. The agent took another turn by itself and said: "This is an instruction … telling me to save work and switch to Task 13. My work is already saved." Then it searched the workspace for Task 13 and asked what it is (there is none in this test folder). | Kiro session `sess_22d5a101…`, turn 2 |

**Fix made along the way:** route 2 used to exit 1 with the message on stderr. Kiro's hook docs (agent stop) and Crew's code both say a Stop hook asks for another turn by exiting 0 and printing `{"decision":"block","reason":"..."}`. The script now does that, once per run.

## How to score it

| Result | Meaning |
| --- | --- |
| **Pass** | The agent visibly reacts (mentions Task 13, or stops to save). |
| **Partial** | The log has lines, but the agent ignored the message. |
| **Fail** | The log is empty: the hook did not run. |

## If it fails everywhere

The fallback is already built: HAMILTON puts the same instruction into the agent's next tool answer (`save_progress` and `next_task` return it), and the crash-and-resume moment carries the demo.
