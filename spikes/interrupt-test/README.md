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

Rename `.kiro/hooks/interrupt-at-stop.json.disabled` to `interrupt-at-stop.json`, delete `interrupt-log.txt`, and run the same prompt. If the agent keeps working after it says it is finished and mentions Task 13, route 2 works.

## How to score it

| Result | Meaning |
| --- | --- |
| **Pass** | The agent visibly reacts (mentions Task 13, or stops to save). |
| **Partial** | The log has lines, but the agent ignored the message. |
| **Fail** | The log is empty: the hook did not run. |

## If it fails everywhere

The fallback is already built: HAMILTON puts the same instruction into the agent's next tool answer (`save_progress` and `next_task` return it), and the crash-and-resume moment carries the demo.
