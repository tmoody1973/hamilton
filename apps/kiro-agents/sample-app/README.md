# Sample to-do app

A deliberately small to-do app with a login. It exists so HAMILTON's coding agents have something real to work on.

Run the tests with `npm test`. Three tests fail on purpose: they are the bugs in the backlog (empty password accepted, search ignores capital letters, date picker shows the wrong month).

## Kiro hooks in `.kiro/hooks/`

- `check-in.json`: at session start, the agent asks HAMILTON where it was.
- `ask-hamilton.json`: after each tool call and before stopping, it asks HAMILTON whether to switch to urgent work.
- `file-failing-tests.json`: when a file in `src/` or `test/` is saved, it runs the tests (`scripts/test-and-report.mjs`). If any fail, it files one critical task with `hamilton add`. While that task is open, saving again files nothing; once it is done, the next failure files a new one. If HAMILTON is down, it says so and the save goes through.

Open this folder as its own Kiro workspace so Kiro loads these hooks.
