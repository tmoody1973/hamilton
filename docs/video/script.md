# HAMILTON: video script (target 2:50, hard limit 3:00)

Replaces the old `docs/video-plan.md`, which was written before the build and claims things we did not do (for example, "the actual software… running now"; the Referee plays recordings).

**The story in one line:** lead with the human moment, show the real thing happening, and use Apollo as proof, not as the pitch.

- **The user:** a developer running three Kiro agents overnight.
- **The claim, kept honest:** a scheduling layer for agent teams. When everyone is busy and something urgent arrives, it goes first, and nothing already done is lost.
- **Why Resurrection:** we ran the original 1969 code and checked HAMILTON against it.

Rules: under 3:00, public on YouTube, shows the project running, no music, NASA material only (public domain). Every scripted or recorded scene gets its caption on screen.

| Time | On screen | Voice-over | Sound / caption |
| --- | --- | --- | --- |
| 0:00–0:14 | Job board replay at `/board/`, **Without HAMILTON** panel. Zoom on "Task 13 is still waiting, behind … other tasks". | "It's 2 a.m. You left three AI agents working on your app. A security fix comes in, and every agent is busy. Without HAMILTON, the fix waits behind thirty routine tasks." | Caption: "Recorded demo · scripted agents" |
| 0:14–0:26 | Same replay, **With HAMILTON** panel. The 1202 alarm banner: "Agent C will pause 'Update the README' (progress saved)". | "With HAMILTON, the least important task is paused with its progress saved, and the fix starts at once. It's done in 200 seconds instead of 640, and nothing is lost." | Same caption |
| 0:26–0:48 | `apollo11-descent-a.mp4`, then `apollo11-descent-b.mp4` (the West crater label is accurate). Then the photo of Margaret Hamilton beside the listings. | "Margaret Hamilton's team solved this in 1969. Minutes before Apollo 11 landed, its computer was overloaded…" (pause for the clip) "…and her software dropped the less important jobs and kept steering." | Play `apollo11-1202.mp3` under the film: "Program alarm." / "It's a 1202." Caption: "NASA 16 mm descent film and air-to-ground audio, July 20, 1969. Public domain." |
| 0:48–1:25 | **The real switch, in Kiro Crew.** Terminal: `sh apps/crew-app/scripts/stage-switch-demo.sh`. Crew chat with `hamilton-agent-a`. Show the `save_progress` answer "Save your work and switch to Task 13", the agent switching, the Crew HAMILTON page with the **1202 FULL** light, then the agent resuming and skipping its saved step. Speed up 2–4× with a clock in the corner. | "This is a real Kiro agent, running in Kiro Crew. Its instructions never mention the urgent task. It saves a step, and HAMILTON's answer tells it to switch. It does the fix, then picks its old task back up, skipping the step it already saved." | Caption: "Real Kiro Crew agent · sped up 3×" |
| 1:25–1:38 | Kiro IDE: the Test 1 stop hook. The agent says it's done, then keeps going: "telling me to save work and switch to Task 13." | "The same message reaches an agent in the Kiro IDE, through a hook that fires when it tries to stop." | Caption: "Kiro IDE · Stop hook" |
| 1:38–2:00 | **Proof: the Referee** at `/#/referee`. Slide to the flood rate, play, the alarm register shows 01202, then the scoreboard: "4 of 5 decisions match, 1 differs on purpose". | "Is that really what Apollo did? We ran the real Apollo 11 lander software in an emulator and overloaded it until it raised its own 1202. Then we scored HAMILTON against it. Every call matches, except one difference on purpose: Apollo threw cleared work away. HAMILTON saves it." | Caption: "Recorded runs of Luminary 099 in an emulator. The 1202 came from a flood of key presses, not the radar." |
| 2:00–2:14 | **The Mission Desk**: the PROG light, keying VERB 0 5 NOUN 0 9 ENTR on the DSKY, 01202 in green, then GO. | "You can try the 1969 job yourself. Read the alarm the way the crew did, and make the call." | Play `apollo11-go-on-that-alarm.mp3`: "We're Go on that alarm." Caption: "Authored training shift · NASA audio" |
| 2:14–2:42 | **Built with Kiro.** Quick cuts, about 4 s each: (1) a spec's EARS requirements beside the property test that enforces them; (2) steering, `product.md` with "never fake a result"; (3) a hook firing on save and the Apollo guard blocking an edit; (4) the `promise-reviewer` custom agent saying "fix first", and the bug it caught; (5) `kirocrew app install …hamilton-crew-app`. | "Kiro built every piece. Each rule started as a spec, enforced by 22 property tests. Steering kept us honest, hooks reran the 1969 comparison on every save, and a custom reviewer agent caught our own mistakes before they shipped. And it installs into Kiro Crew as an app." | Caption: "13 specs · 22 property tests · 7 hooks · 2 custom agents" |
| 2:42–2:55 | Margaret Hamilton photo again, then the end card: site URL, `github.com/tmoody1973/hamilton`, Crew App repo. | "HAMILTON is named for Margaret Hamilton, who coined the term software engineering. She died this September. Her moves now work for AI agent teams." | Play `apollo11-eagle-has-landed.mp3` quietly under the end card. |

About 330 words of voice-over, roughly 2:20 at a calm pace, leaving room for the clips.

## What to record, in order

1. **The board replay:** open `https://hamilton-green-five.vercel.app/board/?replay=./recordings/app2-demo.json`. Record the Without and With panels. Use the slider to land on the moment the fix arrives.
2. **The Crew switch:** with Kiro Crew running and the HAMILTON app enabled:
   - Run `sh apps/crew-app/scripts/stage-switch-demo.sh` and copy the prompt it prints.
   - Open a chat with `hamilton-agent-a` in an empty folder, paste the prompt, and record the chat beside the HAMILTON page.
   - Afterwards, run the capacity reset the script prints.
   - Do two or three takes and keep the clearest.
3. **The IDE stop hook:** in `spikes/interrupt-test`:
   - Rename `.kiro/hooks/interrupt-at-stop.json.disabled` to `.json`, and rename `interrupt-after-tool.json` to `.disabled`.
   - Delete `interrupt-log.txt` and `.stop-fired`, then send the three-files prompt.
   - Rename the hooks back afterwards.
4. **The Referee:** `/#/referee`, flood rate 427 per second, no interference, press Play.
5. **The Mission Desk:** `/?play`, start the shift, key V 0 5 N 0 9 Enter, press G, then Enter. Turn the sound switch on first if you want the clip in the recording.
6. **Kiro evidence:** screen-record the spec, the steering file, a hook run, the reviewer output (`docs/build-log.md` has the text), and the Crew install.
7. Record the voice last, over the cut, and add captions.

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
- "Thousands of tests." There are 22 property tests, each run many times.
