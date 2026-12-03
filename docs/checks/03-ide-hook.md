# Check 3: the failing-tests hook in the Kiro IDE (5 minutes)

**Why:** the video shows a Kiro hook filing urgent work when tests fail. The script behind it is tested, but Kiro itself firing the hook on a save has not been tried yet. This check tries it.

**What it should do:** when you save a file in the sample app's `src/` or `test/` folder, Kiro runs the tests. Three tests fail on purpose (they are the app's bugs), so it files one critical task called "Fix failing tests" on HAMILTON.

## Steps

1. **Start HAMILTON** in a terminal, and leave it running:

   ```bash
   cd ~/Projects/hamilton
   pnpm hamilton serve
   ```

2. **Open the sample app as its own workspace in the Kiro IDE:** File → Open Folder → choose `~/Projects/hamilton/apps/kiro-agents/sample-app`. (It must be this folder, not the whole HAMILTON folder, or Kiro won't load the sample app's hooks.)

3. **Check the hook is loaded:** in Kiro's Agent Hooks panel (the hooks section in the sidebar), look for **"File failing tests with HAMILTON"**.

4. **Trigger it:** open `src/todos.js`, add a blank line at the end, and save (Cmd+S).

5. **Look for the result.** Wait about 10 seconds, then in a second terminal:

   ```bash
   cd ~/Projects/hamilton
   pnpm -s hamilton status
   ```

   **Pass** if you see a task like `fix-tests "Fix failing tests (3 failing): ..." (critical, waiting)`.

6. **Save again** (add another blank line, Cmd+S) and run `pnpm -s hamilton status` again. There should still be only **one** fix-tests task.

7. **Undo your edits** to `src/todos.js` (remove the blank lines) and save.

## If nothing appears

- In Kiro's output or hooks panel, look for a message from the hook, such as "Tests fail, but HAMILTON's board couldn't be read" or "Added task fix-tests". Copy whatever it says.
- If the hook isn't listed in step 3, take a screenshot of the hooks panel.

## Questions (send your answers to Kiro)

1. Step 3: was "File failing tests with HAMILTON" listed? (yes / no)
2. Step 5: did a `fix-tests` task appear? Paste the line from `status`.
3. Step 6: after saving again, was there still only one fix-tests task? (yes / no)
4. Did Kiro show any message from the hook? Paste it.
5. Did Kiro ask you to approve or confirm anything when you saved? What did it say?
