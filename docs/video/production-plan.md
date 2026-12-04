# HAMILTON video: production plan

> **Dec 4 update:** the video was finished to a later order (v2). What the final video says and shows is in [`script-v2.md`](script-v2.md), and where it stands is in [`STATUS.md`](STATUS.md). Where this file disagrees with those two, they win.


How the video gets made by agents, in order, and what stays real. The shot-by-shot brief is in [`SPEC.md`](SPEC.md). The words are in [`script.md`](script.md).

**Deadline:** Devpost, Thursday Dec 4, 2026, 2:00 pm PT. Target: final file by **12:00 noon CT (10:00 am PT)**, so there is time to watch it, upload it and submit by about 2:00 pm CT.

## Decisions (Tarik, Dec 3)

| Question | Decision |
| --- | --- |
| Picture shape | 4:3, 1440×1080, pillarboxed to 1920×1080 with black side bars, like `hyperframes/hamilton-retro-test` |
| Style | Late-1960s and early-1970s TV news: test pattern, slates, sunburst title cards, warm brown, mustard and orange, CRT glow |
| Who records the screens | Agents (ffmpeg plus a scripted browser), including the real Kiro Crew switch |
| Narration | AI voice: Gemini 3.8 Flash TTS with a designed "network anchor" voice, aged with an ffmpeg broadcast filter |
| Music | A period-style news theme generated with Google Lyria, if its API works on our key (see Step 4). Otherwise no music. |
| HyperFrames usage note | Sent |
| Opening | The project is shown working by 0:10: a news "bulletin" of the real switch opens the film, before the title card (a judging rule) |
| Margaret Hamilton | A 24-second "special report" with her 1969 photo, the NASA film and the real 1202 audio |

## What must stay real (the honesty rules)

1. **Every product screen is a real capture** of the real site or the real service. Motion graphics frame it (zoom, caption, lower third); they never redraw it.
2. **The Kiro Crew switch is real footage of a real Crew agent.** If the agent doesn't switch on camera, we don't fake it: we show the earlier proof (the transcript in `spikes/interrupt-test/README.md`) as a labeled card, and say so in the caption.
3. **Terminal scenes show real output**, copied from real runs. Typing may be animated; the text may not be invented.
4. **Captions say what each scene is:** "Recorded demo · scripted agents", "Real Kiro Crew agent · sped up 3×", "Recorded runs of Luminary 099 in an emulator".
5. **NASA material is real and credited**, and plays untouched. The narrator gets the vintage filter; the NASA audio doesn't.
6. **AI-generated parts are labeled** in the YouTube description and on Devpost: "Narration: AI voice (Gemini TTS). Music: AI-generated (Google Lyria)."
7. **Every number on screen is current:** 312 tests, 24 property tests, 15 specs, 9 hooks, 2 custom agents, 22 code-review findings fixed, 200 s vs 640 s. The test project's "13 / 22 / 7" card is out of date and must not be reused.

## The steps

### Step 1. Capture the screens (agent, about 1.5 hours)

Captured at 1440×1080 (4:3) with the browser at 1440×1080 CSS pixels and 2× device scale, so text stays sharp after the CRT pass. Each capture is a real-time browser recording: Chrome's screencast frames are saved and joined with ffmpeg at 30 fps. ego-browser sets pages up (it takes screenshots and clicks but doesn't record video).

| # | Capture | Source | Length | Notes |
| --- | --- | --- | --- | --- |
| C1 | Front door: headline and story box | https://hamilton-green-five.vercel.app/ | 8 s | Slow scroll from the top to the three buttons |
| C2 | Board replay, "Without HAMILTON" | `/board/?replay=./recordings/app2-demo.json`, slider at the fix's arrival | 8 s | Guide box closed first so the panels are high on the page |
| C4 | `hamilton add` and `hamilton status` | real run against Crew's HAMILTON (`http://127.0.0.1:9141`) | text | The real output is saved to a file; Step 3 animates it as a terminal card |
| C5 | **The Crew switch** | Crew dashboard, chat with `hamilton-agent-a`, next to the HAMILTON page | 2–4 min real time | Staged with `stage-switch-demo.sh --cli`. Uses Crew credits. Up to 3 takes. Sped up 3× in the edit. |
| C6 | Crew HAMILTON page, the 1202 FULL light | Crew dashboard | 6 s | Recorded during C4/C5 |
| C7 | Referee: guide box, Play, 01202, scoreboard | `/#/referee`, 427 per second | 20 s | |
| C8 | Lineage panel, first row (`CCS NEWJOB`) | `/#/referee`, scrolled down | 6 s | |
| C9 | Margaret Hamilton photos | `apps/apollo/public/about/hamilton-listings.jpg`, `hamilton-command-module.jpg` | stills | Public domain; credits in `SPEC.md` shot 6 |
| C10 | Kiro evidence | real files, shown as code cards | 4 s each | The Kiro IDE is a desktop app, not a web page, so agents can't record it. The cards show the real file text with its path: a spec and its property test, `product.md`, the failing-tests hook, the code reviewer's findings, `kirocrew app install`. Tarik may swap in IDE recordings if he makes them. |

All captures go to `hyperframes/hamilton-news/assets/captures/`, with a `captures.md` that says when and how each was made.

### Step 2. Make the narration (agent, about 45 minutes)

1. **Create the voice once** (`POST /v1beta/voices`, model `gemini-3.8-flash-tts`, `type: "prompted"`, `store: true`, `gender: "male"`, `language_code: "en-US"`). Description: *"A network evening-news anchor in his mid-40s from the late 1960s, with a deep, resonant baritone, a Mid-Atlantic broadcast accent, crisp consonants, and a grave, measured, authoritative cadence."* Described in general terms, not modeled on a real anchor. Save the `voice_...` ID in `hyperframes/hamilton-news/audio/voice.json`. Tarik listens to the preview before anything else is read.
2. **Read one clip per scene** (`POST /v1beta/interactions`), using the lines in `SPEC.md`. Delivery goes in `speech_metadata.style` (for example "grave, steady evening-news delivery, slightly slow"), never in the text. `<short pause>` between sentences where a beat is wanted.
3. **Check every clip by ear and by transcript:** names that TTS often gets wrong ("HAMILTON", "Kiro", "Luminary", "twelve-oh-two"). Write numbers the way they should be said: "twelve-oh-two", "two hundred seconds".
4. **Age it** with ffmpeg: `highpass=f=300,lowpass=f=5000,acompressor=threshold=-18dB:ratio=4,equalizer=f=2500:t=q:w=1:g=3`, plus a little tape hiss at about -42 dB. Tuned by ear on the first clip, then the same chain on all.
5. Measure each clip's length. The scene lengths in `SPEC.md` stretch or shrink to fit the voice, not the other way round.

### Step 3. Music (agent, about 30 minutes, optional)

- **Check first** that Google Lyria can be called with our Gemini key, from Google's own docs. If it can't, or the result sounds wrong, the video has no music, as the old script planned.
- **The brief for Lyria:** an original 1970s TV-news theme: brass stabs, a snare roll, a teletype-style rhythm, about 100 BPM. Two pieces: a 6 s opening sting and a 20 s quiet bed for the end card. **Not** an imitation of any real network's theme.
- **In the mix:** the sting under the slate; the bed under the end card only, 18 dB under the voice. No music under the NASA audio or the Crew switch.

### Step 4. Build the video in HyperFrames (agent, about 2 hours)

- New project `hyperframes/hamilton-news/`, built from the test project's look and fonts (Shrikhand, Righteous, VT323, Montserrat). One sub-composition per scene in `compositions/`.
- Scenes and timing: `SPEC.md`. Assets: the captures, the NASA clips from `docs/video/assets/`, the voice clips, the music.
- Before hand-building a named effect (an iris wipe, a test pattern, a lower third), search the HyperFrames registry for one.
- `npx hyperframes check --json`: fix every error.

### Step 5. Review, render and the CRT pass (agent, about 1 hour)

1. `npx hyperframes snapshot --review`, and look at every shot in `SPEC.md`'s QA list. Write `REVIEW.md`.
2. Open the HyperFrames preview and send Tarik the link. **Stop here until Tarik says the preview is right.**
3. Render the clean 1440×1080 file.
4. CRT pass with `crt.sh`, in two strengths:
   - **full** on title cards, the cold open, the Apollo film and the end card;
   - **light** on product screens (no blur, half the scanline darkening, no barrel distortion), so judges can read the text.
   The CRT pass ends with the pillarbox to 1920×1080.
5. Mux the mixed audio. Final check: length under 3:00, loudness about -16 LUFS, no clipping.

### Step 6. Tarik (about 30 minutes)

Watch it once start to finish. Then follow `docs/checks/06-before-submit.md`: upload to YouTube as Public with the credits in the description, and submit.

## Who does what

| Who | What |
| --- | --- |
| Agents | Steps 1–5: captures, voice, music, build, review, render |
| Tarik | Listens to the voice preview (Step 2.1), approves the HyperFrames preview (Step 5.2), watches the final, uploads and submits |

## Risks and fallbacks

| Risk | Fallback |
| --- | --- |
| The Crew agent doesn't switch on camera | Retake up to 3 times. Then use the earlier real proof as a labeled card. Never fake it. |
| Lyria isn't available or sounds wrong | No music |
| The voice sounds wrong after 3 tries | Use Gemini's closest prebuilt voice with the same style note, or Tarik reads the script |
| Product text unreadable after the CRT pass | Use the light CRT strength, or none, on that scene |
| Running out of time | The crash replay is already cut. Next: two of the five Kiro cards, then the "Try it" card. Never cut the bulletin (shot 1), the Margaret Hamilton report or the Referee. |

The Mission Desk scene was dropped to make room for the bulletin and the special report. The game is still linked from the site.
