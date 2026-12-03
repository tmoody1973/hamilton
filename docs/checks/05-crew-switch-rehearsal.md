# Check 5: rehearse the Crew switch for filming (15 minutes)

**Why:** this is the main scene of the video (0:38–1:28). Rehearse it once without recording so the real take goes smoothly. The same steps are in `docs/video/script.md`.

**What happens:** Agent A in Kiro Crew is working on routine release notes. You file an urgent fix with `hamilton add`. HAMILTON raises 1202, and the next time Agent A saves a step, HAMILTON's answer tells it to switch. It does the fix, then goes back to the release notes.

## Setup

1. **Start Kiro Crew** if it isn't running, and make sure the HAMILTON app is enabled (it was updated to 0.1.3).

2. **Terminal, in the HAMILTON folder:** stage the scene:

   ```bash
   cd ~/Projects/hamilton
   sh apps/crew-app/scripts/stage-switch-demo.sh --cli
   ```

   It prints three things: the `hamilton add` command, the `hamilton status` command, and the prompt for the agent. Keep that window open.

3. **Arrange the screen:** terminal on the left, Crew's **HAMILTON** page on the right (the dashboard page with the warning lights). Make the terminal text big (Cmd and + a few times).

## The rehearsal

4. **Copy and run the `hamilton add` command** the script printed. You should see "Every agent is busy, so it goes to Agent A at its next check-in", and the **1202 FULL** light on the HAMILTON page.

5. **Run the `hamilton status` command** it printed. Task 13 should say "goes to Agent A at its next check-in".

6. **Open a chat with `hamilton-agent-a`** in Crew, in an **empty folder**, and paste the prompt the script printed.

7. **Watch for three moments** (these are what the video needs):
   - a `save_progress` answer saying **"Save your work and switch to Task 13"**;
   - the agent writing `notes/fix.txt`;
   - the agent going back to the release notes and skipping the note it already saved.

8. **Put the slots back** with the command the script printed at the end:

   ```bash
   curl -X POST http://127.0.0.1:9141/capacity -H 'content-type: application/json' -d '{"capacity":3}'
   ```

## Questions (send your answers to Kiro)

1. Step 4: did the 1202 FULL light come on? (yes / no)
2. Step 7: did you see all three moments? Which ones were missing?
3. About how long did the agent take from your prompt to finishing everything?
4. Was anything on screen too small or hard to read for a video?
5. Anything that went differently from this page?

When the rehearsal works, record it for real (2 or 3 takes), following `docs/video/script.md`.
