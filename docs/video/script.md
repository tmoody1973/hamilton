# HAMILTON: video script (target 2:55, hard limit 3:00)

> **Superseded for timing and shots by [`SPEC.md`](SPEC.md)** (Dec 3): the film now opens with a news "bulletin" showing the project working by 0:10, and adds a Margaret Hamilton special report. The recording notes, assets table and "Things not to say" below still apply. How it's made: [`production-plan.md`](production-plan.md).

Rewritten Dec 3, 2026, for the finished build: the front door, `hamilton add` on camera, the real Crew switch, the Referee with its Lineage panel, and the Kiro code reviewer.

**The story in one line:** lead with the human moment, show the real thing happening, and use Apollo as proof, not as the pitch.

- **Who it's for:** a developer running three Kiro agents overnight.
- **The problem:** urgent work arrives while every agent is busy. It waits in line, and an agent that crashes starts over.
- **What HAMILTON does:** urgent work goes first, less important work is paused with its progress saved, and every alarm is explained in plain English.
- **Why Resurrection:** we ran the original 1969 code and checked HAMILTON against it.

Rules: under 3:00, public on YouTube, shows the project working, no music, NASA material only (public domain). Every scripted or recorded scene gets its caption on screen.

| Time | On screen | Voice-over | Sound / caption |
| --- | --- | --- | --- |
| 0:00–0:18 | **The front door** (`/`): headline, then the story box. Cut to the job board replay, **Without HAMILTON** panel: "Task 13 is still waiting, behind … other tasks". | "You're running three Kiro agents overnight. One is halfway through a routine refactor when a security fix comes in, and every agent is busy. Without a scheduler, the fix waits in line behind thirty routine tasks." | Caption on the board: "Recorded demo · scripted agents" |
| 0:18–0:38 | `apollo11-descent-a.mp4`, then `-b.mp4`. Then the photo of Margaret Hamilton beside the listings. | "Margaret Hamilton's team met this problem in 1969. Minutes before Apollo 11 landed, its computer was overloaded…" (pause for the clip) "…and her software kept the most important jobs running, dropped the rest, and the landing went on." | `apollo11-1202.mp3` under the film: "Program alarm." / "It's a 1202." Caption: "NASA 16 mm descent film and air-to-ground audio, July 20, 1969. Public domain." |
| 0:38–0:55 | **The fix arrives, for real.** Terminal beside the Crew HAMILTON page. Type `hamilton add "URGENT: …" --priority critical --id 13`. The answer: "Every agent is busy, so it goes to Agent A at its next check-in…". The **1202** light comes on. Then `hamilton status`. | "This is HAMILTON. The fix comes in from a terminal. Every agent is busy, so HAMILTON raises a 1202, and tells us in plain English what happens next: Agent A's routine task will be paused, with its progress saved." | Caption: "Real HAMILTON, running in Kiro Crew" |
| 0:55–1:28 | **The real switch.** Crew chat with `hamilton-agent-a`. Its `save_progress` answer says "Save your work and switch to Task 13". The agent writes the fix, then picks up its old task and skips the step it saved. Speed up 2–4× with a clock in the corner. | "This is a real Kiro agent. Its instructions never mention the fix. It saves a step, and HAMILTON's answer tells it to switch. It does the fix, then goes back to its old task and skips the step it already saved. Nothing ran twice." | Caption: "Real Kiro Crew agent · sped up 3×" |
| 1:28–1:42 | **A crash.** Board replay at the crash: Agent C's ghost card "Waiting to resume", then a new session resumes after "tests written". Then the **With HAMILTON** panel: the fix done in 200 s. | "And when an agent crashes, its progress is saved. A new session asks HAMILTON where it was and carries on. In our demo run, the fix is done in 200 seconds instead of 640, and no finished step is repeated." | Caption: "Recorded demo · scripted agents" |
| 1:42–2:04 | **Proof: the Referee** (`/#/referee`). Hold on "What this page is for" for a beat. Press Play: the alarm register shows 01202, then the scoreboard. Scroll to the **Lineage panel**: `CCS NEWJOB … SEE IF A JOB OF HIGHER PRIORITY IS PRESENT, AND IF SO, CHANGE JOBS.` | "Is that really what Apollo did? We overloaded the real Apollo 11 lander software in an emulator until it raised its own 1202, and scored HAMILTON against it. Every call matches but one, which differs on purpose: Apollo threw cleared work away, and HAMILTON saves it. And each rule points to the exact 1969 line it comes from." | Caption: "Recorded runs of Luminary 099 in an emulator. The 1202 came from a flood of key presses, not the radar." |
| 2:04–2:12 | **The Mission Desk** (`/#/desk`): the PROG light, VERB 0 5 NOUN 0 9 ENTR, 01202, then GO. | "You can try the 1969 job yourself." | `apollo11-go-on-that-alarm.mp3`: "We're Go on that alarm." Caption: "Authored training shift · NASA audio" |
| 2:12–2:36 | **Built with Kiro.** Quick cuts, about 4 s each: (1) a spec's requirements beside the property test that enforces it; (2) steering `product.md`, "Never fake a result"; (3) the sample app's hook filing a critical task when a test fails; (4) Kiro's code reviewer findings card, then `promise-reviewer` saying "fix first"; (5) `kirocrew app install …hamilton-crew-app`. | "Kiro built every piece. Each rule started as a spec, enforced by property tests. Steering kept us honest. Hooks rerun the 1969 comparison on every save, and file failing tests as urgent work. Kiro's code reviewer found twenty-two issues in our new code, and we fixed every one. And it installs into Kiro Crew as an app." | Caption: "15 specs · 24 property tests · 9 hooks · 2 custom agents + Kiro's code reviewer" |
| 2:36–2:55 | Margaret Hamilton photo, then the end card: the promise, the site URL, `github.com/tmoody1973/hamilton`, the Crew app repo. | "If you run AI agents, HAMILTON makes sure the urgent job finishes and finished work is never lost. It's named for Margaret Hamilton, who's credited with naming software engineering. She died this September. Her moves now work for AI agent teams." | `apollo11-eagle-has-landed.mp3` quietly under the end card. End card text: "Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost." |

About 380 words of voice-over, roughly 2:35 at a calm pace, leaving room for the clips. If it runs long, cut the Mission Desk scene first, then shorten "Built with Kiro" to three cuts.

## What to record, in order

1. **The front door and the board replay.** Open `https://hamilton-green-five.vercel.app/` and record the headline and story box. Then click **Watch it work** and record the Without and With panels. Use the slider to land on the moment the fix arrives, and again on the crash (the ghost card).
2. **The fix arrives, then the Crew switch.** With Kiro Crew running and the HAMILTON app enabled:
   - Run `sh apps/crew-app/scripts/stage-switch-demo.sh --cli`. It gives Agent A a routine task and leaves the urgent one for you.
   - Open the Crew HAMILTON page next to a terminal. Start recording.
   - Run the two commands the script prints: `HAMILTON_URL=http://127.0.0.1:9141 pnpm -s hamilton add "URGENT: write notes/fix.txt saying the login fix is in" --priority critical --id 13`, then `… pnpm -s hamilton status`. The 1202 light should come on.
   - Open a chat with `hamilton-agent-a` in an empty folder and send the prompt the script printed. Record the chat beside the HAMILTON page.
   - Afterwards, run the capacity reset the script prints.
   - Rehearsed Dec 3: `hamilton add` raised 1202 and reserved Task 13 for Agent A, the same state as the filmed switch. The agent part was proven earlier (Test 1). Do two or three takes and keep the clearest.
3. **The Referee:** `/#/referee`. Hold on the "What this page is for" box. Flood rate 427 per second, no interference, press Play. Then scroll to the Lineage panel.
4. **The Mission Desk:** `/?play` (straight into the shift), start it, key V 0 5 N 0 9 Enter, press G, then Enter. Turn the sound switch on first if you want the clip in the recording.
5. **Kiro evidence** (screen-record each for a few seconds):
   - a spec in `.kiro/specs/` and its property test;
   - `.kiro/steering/product.md`;
   - the failing-tests hook: open `apps/kiro-agents/sample-app` as its own Kiro workspace, start HAMILTON, save a file in `src/`, and show the critical task appear on the board. This is the one piece not yet tried inside Kiro itself. If it doesn't fire, show `node scripts/test-and-report.mjs` in a terminal instead and say "the hook runs this script";
   - Kiro's code reviewer findings card (reviews `rev-700a46e3` and `rev-bb9bde97`, or the text in `docs/kiro-writeup.md`) and the `promise-reviewer` output (`docs/build-log.md`);
   - `kirocrew app install https://github.com/tmoody1973/hamilton-crew-app`.
6. Record the voice last, over the cut, and add the captions.

## Assets (all in `docs/video/assets/`)

| File | What | Credit |
| --- | --- | --- |
| `apollo11-descent-a.mp4`, `apollo11-descent-b.mp4` | 8 s each, silent, from the 16 mm descent film | NASA. Synchronized and composited by René and Jonathan Cantin for the Apollo Lunar Surface Journal. Public domain (Wikimedia Commons, "AP11 FINAL APPROACH.ogv"). |
| `apollo11-1202.mp3` | "Program alarm." / "It's looking good to us. Over." / "It's a 1202." (102:38:26) | NASA Public Affairs loop, public domain. Clip courtesy John Stoll (NASA Johnson), via the Apollo Lunar Surface Journal. |
| `apollo11-1201.mp3` | Aldrin: "Program alarm… 1201." / Armstrong: "1201." / Houston: "Roger. 1201 alarm. We're Go. Same type. We're Go." (102:42:19) | Same |
| `apollo11-go-on-that-alarm.mp3` | "Roger. We got you… We're Go on that alarm." (102:38:53) | Same |
| `apollo11-eagle-has-landed.mp3` | "…Tranquility Base here. The Eagle has landed." (102:45:58) | Same |
| Margaret Hamilton photo | `apps/apollo/public/about/hamilton-listings.jpg` | Draper Laboratory, 1969; restored by Adam Cuerden. Public domain. |

Put the credits in the YouTube description too. Don't show the NASA logo or suggest NASA endorses this. The mission patch on the film's title card isn't in our clips.

## Things not to say

- "The real Apollo software is running right now." The Referee plays recordings.
- "The radar caused the 1202 in our test." Ours came from key presses.
- "HAMILTON matches Apollo" without "on these recorded overloads".
- "Works with any agent." Only Kiro and Kiro Crew are tested.
- "HAMILTON interrupts an agent." It switches work only when the agent checks in, never mid-step.
- "A real agent crashed and resumed." The crash scene is the scripted demo. The real Crew agent was switched, not crashed.
- "Thousands of tests." Say "property tests": there are 24, each run many times.
