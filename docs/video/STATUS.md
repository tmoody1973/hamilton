# Video: where it stands (Dec 4, 2026, 09:30 CT)

## Finished (Tarik approved draft 2; draft 3 is the same video trimmed to 2:59.4)

- **The file:** `~/Desktop/hamilton-video/hamilton-final-draft3.mp4`, 2:59.4 (179.4 s; draft 2 was 3:03, and the rules say under 3 minutes, so pauses between lines were shortened, no words cut), 1920x1080, 4:3 picture with black side bars, about -14 LUFS. Made from `hyperframes/hamilton-news/` (not in git): `renders/clean.mp4` from `npx --yes hyperframes@0.8.173 render`, then `sh tools/crt-final.sh renders/clean.mp4 renders/hamilton-final.mp4 "3.4-21.3,23.35-42.65,83.7-88.3,92.7-136.4"` (full CRT look on cards, film and photos; a lighter one on the product screens so the text stays readable).
- **What it says and shows:** [`script-v2.md`](script-v2.md). It replaces the order and timing in `SPEC.md` and `production-plan.md`.
- **Fixed in draft 2:** overlapping voices around 0:45 (two narration lines and the NASA 1202 radio) and at the end (the Eagle clip under the sign-off). A timeline check shows no voice or NASA clips overlap now.
- **Labels for YouTube and Devpost:** "Narration: AI voice (Gemini TTS). Music: AI-generated (Google Lyria)." NASA film, audio and photos are public domain; credits are in `hyperframes/hamilton-news/CREDITS.md`.
- **To re-render:** run the render with stdin from /dev/null (`nohup sh -c 'CI=1 npx --yes hyperframes@0.8.173 render --output renders/clean.mp4' < /dev/null > /tmp/render.log 2>&1 &`). Without that, a background render freezes when it tries to write to the terminal. Render about 5 min, CRT pass about 3 min.

## Earlier notes (kept for history)


Read this first if you're picking up the video in a new chat. The plan is [`SPEC.md`](SPEC.md) (shots and timing) and [`production-plan.md`](production-plan.md) (steps and honesty rules). Deadline: Devpost, **Dec 4, 2:00 pm PT = 4:00 pm CT** (this Mac runs on Central time, and times in these notes are Central). Target: finished file by 12:00 noon CT, submit by about 2:00 pm CT.

## Done

- **Narration, all 9 lines** (Tarik approved the vintage sound): `hyperframes/hamilton-news/audio/vo01..vo10-*-final.wav` (vo05 is cut). Gemini 3.8 Flash TTS designed voice `voice_p7pl60rluwcz` (in `audio/voice.json`), made with `audio/tts.py`, aged with `audio/vintage.sh`, pauses shortened and 8% faster with `audio/tighten.sh`. Total voice 155.9 s. Lines are in `audio/lines.json`. Key file: `~/.config/hamilton/gemini-key`.
- **Website captures** in `hyperframes/hamilton-news/assets/captures/` (made with `tools/capture.mjs` and `tools/shots.mjs`):
  - `c1-front-door.mp4`: the front door
  - `c2-board-without.mp4`: the board, "Task 13 is still waiting, behind 21 other tasks"
  - `c7-referee.mp4`: the Referee playing, 01202, the scoreboard
  - `c8-lineage.mp4`: the Lineage panel, `CCS NEWJOB`
- **Real terminal output** for the `hamilton add` / `hamilton status` card: `assets/captures/c4-terminal-take2.txt` (or take 1). Real output, word for word.
- The crash scene was dropped (Tarik chose it), and the Mission Desk scene too. The video is 2:58.

## Done Dec 4 after the restart

- **The real Crew switch is filmed: take 7**, `assets/captures/c5-live-board-take7.mp4` (55.7 s). The live job board, served from this Mac (`dist/site` on http://127.0.0.1:8765, because the https site can't read Crew's plain-http HAMILTON), shows: Agent A starts the release notes (07:02:18), the fix is filed (07:02:21), 1202, Agent A pauses the notes with progress saved and takes the fix (07:02:26), fix done (07:02:28), picks the notes back up from saved progress (07:02:32), finishes. Files written once each: notes/1-5.txt and fix.txt. About 5 Crew credits per take. Take 6 made the same switch but filmed the recorded demo by mistake (the https block).
- Real terminal output for that take: `assets/captures/c4-terminal-take7.txt`.
- **DSKY shot** `assets/captures/c9-dsky.mp4`: PROG light, V05 N09 ENTR, 01202. Goes in the special report over the last 3 s of the NASA 1202 audio (Tarik agreed).
- Fixed in the product: the job board showed a real service's times as "29939815:47"; it now shows the time of day (test added).

- **Take 8 (use this one): the real CLI on camera.** VHS (charmbracelet/vhs) typed and ran the real `hamilton add` and `hamilton status` in an amber terminal while the real Crew agent worked: `assets/captures/c4-terminal-take8.mp4` (18.6 s) and the live board at the same moment, `assets/captures/c5-live-board-take8.mp4`. `status` caught the switch live: Agent A on Task 13, Task 14 "paused, resumes from Wrote notes/4.txt". Tape: `tools/terminal.tape`.
- **Try it line re-read** to name MCP and the HAMILTON command (vo09, 11.7 s, take 3 in use; takes 1-3 on Tarik's Desktop to pick from).

## History: the Crew switch takes (C5)

Script: `sh hyperframes/hamilton-news/tools/take-switch.sh <take-number>`. It stages Crew's HAMILTON (one slot, a five-note release-notes task), films the live board, starts the real Crew agent `hamilton-agent-a` headless (15-credit cap), files the urgent fix with `hamilton add` once the agent starts, and stops when it finishes.

What happened so far:

| Take | Result | Why |
| --- | --- | --- |
| 1 | Agent never ran | Kiro Crew's gateway wasn't running |
| 2 | No switch | Agent took over 2 min to start, so HAMILTON held its task as "silent" (correct), which cleared the reservation |
| 3 | No visible switch | The fix arrived just before the agent's last save |
| 4 | No switch | Take 3's clean-up reset the slot count to 3 in the middle of take 4 (my mistake) |
| 5 | Stuck at "starting" | The machine was overloaded (load average 90-140); Tarik restarting the Mac |

HAMILTON behaved correctly in every take. The problem is staging and machine load.

**(Done: steps below were how take 6-7 were run.)**

1. Start the Crew gateway: `nohup ~/.local/bin/kirocrew gateway > /tmp/crew-gateway.log 2>&1 &`, then wait until `curl -s http://127.0.0.1:5476/` answers and `curl -s http://127.0.0.1:9141/health` says `{"ok":true}`.
2. Check the machine is calm: `uptime` load average under about 8.
3. Run `sh hyperframes/hamilton-news/tools/take-switch.sh 6`, and wait for "done; slot count back to 3" before starting another take.
4. Check the board's log (`curl -s http://127.0.0.1:9141/board`) for "Agent A paused…" / "Save your work and switch", then the fix done, then the release notes resumed. If it switched, the video is `assets/captures/c5-live-board-take6.mp4`.
5. If it fails twice more, fall back as `production-plan.md` says: use the earlier proven switch (`spikes/interrupt-test/README.md`) as a labeled card. Never fake it.

## Still to do after C5

1. The Kiro evidence cards (C10) from the real files.
2. Build the video in HyperFrames: `hyperframes/hamilton-news/`, from Tarik's test `hyperframes/hamilton-retro-test/` (its look, fonts and `crt.sh`), following `SPEC.md`.
3. Optional music with Google Lyria (not checked yet).
4. `npx hyperframes check`, snapshot review, preview for Tarik, render, CRT pass, mix.
5. Tarik: watch, upload, submit (`docs/checks/06-before-submit.md`).

## Things to know

- `hyperframes/` is not in git (big media files). It's on disk only.
- The machine had 782 processes and heavy Spotlight indexing. Consider excluding `~/Projects/hamilton/hyperframes` from Spotlight.
- In this shell, `cut` is a custom function that runs ffmpeg. Use `/usr/bin/cut`.
