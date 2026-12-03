# Check 4: the urgent switch in the Kiro CLI (10 minutes, optional)

**Why:** a Kiro CLI agent already took a task and finished it. This checks the main promise in the Kiro CLI: when urgent work arrives and every agent is busy, the agent switches to it, then comes back to its old task without redoing saved steps. If it passes, we can say the switch works in the IDE, Crew and the CLI.

**You need three terminals.** Terminal 1 runs HAMILTON. Terminal 2 is the Kiro CLI chat. Terminal 3 is for HAMILTON commands.

## Setup

1. **Terminal 1:** start HAMILTON (skip if it's still running from before):

   ```bash
   cd ~/Projects/hamilton
   pnpm hamilton serve
   ```

2. **Terminal 3:** clear the board and set **one** agent slot. HAMILTON only pauses work when every slot is busy, so with the default 3 slots nothing would switch.

   ```bash
   cd ~/Projects/hamilton
   curl -X POST http://127.0.0.1:4141/reset -H 'content-type: application/json' -d '{}'
   curl -X POST http://127.0.0.1:4141/capacity -H 'content-type: application/json' -d '{"capacity":1}'
   pnpm -s hamilton add "Write three files a.txt, b.txt, c.txt, saving progress after each" --id 2 --priority can_wait
   ```

3. **Terminal 2:** start a fresh chat in the test folder:

   ```bash
   cd ~/Projects/hamiltoncli-test
   rm -f a.txt b.txt c.txt fix.txt
   kiro-cli chat
   ```

## The test

4. **Paste this prompt into the chat** (it never mentions the urgent task; the agent can only learn about it from HAMILTON):

   ```text
   You are Agent A. Check in with HAMILTON: call where_was_i with agent "Agent A". If it gives you no task, call next_task with agent "Agent A". Do the task you are given one file at a time. After each file, call save_progress with the task id, a short step id (a, b or c) and the step name. Read every answer from HAMILTON. If an answer says "Save your work and switch to Task N", stop that task and call next_task, then do the task it gives you. When any task is finished, call save_progress with step id done, then call next_task again. Keep going until next_task says there is nothing to do.
   ```

5. **Approve the tool calls slowly.** As soon as `a.txt` is written (and before the agent saves its second file), go to **terminal 3** and add the urgent task:

   ```bash
   pnpm -s hamilton add "URGENT: write fix.txt saying the login fix is in" --priority critical --id 3
   ```

   You should see `... Every agent is busy, so it goes to Agent A at its next check-in ...`

6. **Watch the chat.** After its next `save_progress`, HAMILTON's answer should say **"Save your work and switch to Task 3"**. The agent should then write `fix.txt`, save Task 3 done, go back to Task 2, and finish the remaining files without rewriting the ones it saved.

7. **Terminal 3:** check the result:

   ```bash
   pnpm -s hamilton status
   ```

   **Pass** if it ends with `Done: 2.`

8. **Terminal 3:** put the slots back:

   ```bash
   curl -X POST http://127.0.0.1:4141/capacity -H 'content-type: application/json' -d '{"capacity":3}'
   ```

## Questions (send your answers to Kiro)

1. Step 5: after `hamilton add`, did it say the task goes to Agent A? (yes / no)
2. Step 6: did you see "Save your work and switch to Task 3" in the chat? Paste the line if you can.
3. Did the agent write `fix.txt`? (yes / no)
4. Did it go back to Task 2 afterwards? (yes / no)
5. Did it rewrite any file it had already saved (for example `a.txt` twice)? (yes / no / not sure)
6. Step 7: what did `status` say at the end? Paste it.
7. Kiro can read HAMILTON's log to confirm. Just say "done" and leave HAMILTON running.
