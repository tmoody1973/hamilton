# Check 2: the hosted HAMILTON with the judges' token (5 minutes)

**Why:** judges will connect to `https://hamilton.moodyco.dev` with the token you give them on Devpost. This proves the token works, and that the board refuses changes without it.

**Where:** a terminal, in the HAMILTON folder.

```bash
cd ~/Projects/hamilton
```

## Steps

1. **Reading needs no token.** Run:

   ```bash
   HAMILTON_URL=https://hamilton.moodyco.dev pnpm -s hamilton status
   ```

   You should see `HAMILTON is on.` and the board.

2. **Adding without the token is refused.** Run:

   ```bash
   HAMILTON_URL=https://hamilton.moodyco.dev pnpm -s hamilton add "Judge check" --id judge-check
   ```

   You should see `HAMILTON refused: this service needs the write token.`

3. **Adding with the token works.** Run (this reads the token from its file; it is not printed):

   ```bash
   HAMILTON_URL=https://hamilton.moodyco.dev HAMILTON_TOKEN=$(cat ~/.config/hamilton/write-token) pnpm -s hamilton add "Judge check" --id judge-check
   ```

   You should see `Added task judge-check "Judge check" as normal.`

4. **See it on the live board:** open https://hamilton-green-five.vercel.app/board/?api=https://hamilton.moodyco.dev. The task "Judge check" should be listed.

5. **Clear the board again** so judges start fresh:

   ```bash
   curl -X POST https://hamilton.moodyco.dev/reset -H "Authorization: Bearer $(cat ~/.config/hamilton/write-token)" -H 'content-type: application/json' -d '{}'
   ```

   You should see `{"ok":true}`. (It also clears itself after an hour with no activity.)

## Questions (send your answers to Kiro)

1. Step 1: did you see the board? (yes / no, and what it said)
2. Step 2: did it refuse without the token? (yes / no)
3. Step 3: did it add the task with the token? (yes / no)
4. Step 4: did "Judge check" appear on the live board? (yes / no)
5. Step 5: did the reset say `{"ok":true}`? (yes / no)

**Don't paste the token itself into any message.** It goes only in Devpost's judges-only testing field (Check 6).
