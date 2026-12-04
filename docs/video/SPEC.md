# HAMILTON video: SPEC (the brief the agents build from)

> **Dec 4 update:** the video was finished to a later order (v2). What the final video says and shows is in [`script-v2.md`](script-v2.md), and where it stands is in [`STATUS.md`](STATUS.md). Where this file disagrees with those two, they win.


Format: HyperFrames' `SPEC.md`, with a number wherever there would be an adjective. How it gets made: [`production-plan.md`](production-plan.md). This replaces the timing in [`script.md`](script.md); `script.md` keeps the recording notes, assets and "things not to say".

```text
GOAL:    A judge sees HAMILTON working in the first 10 seconds, then understands in plain
         words who it's for, why it matters, and that the 1969 code backs it up. They
         remember it as "the Apollo newscast" and know how to try it.
OUTPUT:  HyperFrames, 1440 x 1080 (4:3), 30 fps. After render, ffmpeg pillarboxes it to
         1920 x 1080 with black side bars, with the CRT pass (crt.sh).
TIME:    3:00 = 180 s x 30 fps = 5,400 frames (the tribute fits by trimming the Try it card by 1 s and moving the Eagle clip into the tribute). Hard limit 3:00. Timing below is set by
         the real narration clips (hyperframes/hamilton-news/audio/*-final.wav). Music (if any) ~100 BPM,
         18 frames per beat, used only in the slate sting and the end card.
```

## The rule this film is built around

**The project is shown working by 0:10.** The video opens like a newscast's breaking bulletin. The real urgent fix is filed, the real 1202 light comes on, and the real Kiro Crew agent switches, all before the title card. The story, the Apollo history and the proof come after.

## LOOK: late-1960s and early-1970s TV news, built from one medium

The medium is **a 1970 local-news broadcast on a CRT set**: studio title cards are painted flat colour, captions are white-on-dark "super" lower thirds, and the picture is a slightly soft, warm, scanlined tube.

- **Ground:** flat colour cards only, no gradients except the sunburst. Brown `#5a2f17`, cream `#f3e6c8`, ink `#1d120b`.
- **Ink:** cream `#f3e6c8` on dark cards, ink `#1d120b` on cream cards. Every word that must be read.
- **Accent:** mustard `#f2b33d`, on **one word or number per shot** (the time "2:00 a.m.", "1202", a stat). Orange `#e8762b`, red `#c8442f` and teal `#2a7f7a` appear only in the four-stripe band and the stat tiles.
- **Alarm amber:** `#ffb000` in VT323, only for DSKY-style alarm bugs ("PROG ALARM 01202").
- **Type:**
  - Display: Shrikhand 400, 120–220 px, tracking 0, hard drop shadow 8 px and 16 px offsets (red, then ink).
  - Headline and lower third: Righteous 400, 44–64 px, tracking +0.04 em.
  - Body: Montserrat 700, 34 px minimum.
  - Readouts and URLs: VT323, 64–88 px.
  - Nothing that must be read is under 28 px.
- **Lower third ("super"):** a 44 px tab of mustard/orange/red bars, then an ink box with cream Righteous text at 34 px, 74 px tall, 70 px from the left and bottom edges.
- **Product screens:** real captures, filling at least 80% of the frame, at 2× device scale. They're shown flat, with no redrawing, no added UI and no frames around them.
- **CRT pass (after render):**
  - Full strength on cards, the cold-open slate, the Apollo film and the end card: 0.8 blur, noise 9, scanlines at 55% every 4th line, barrel 0.05/0.02, vignette PI/4.5, saturation 0.78.
  - Light strength on product screens so the text stays readable: no blur, noise 4, scanlines at 80%, no barrel, saturation 0.9.

## OBJECTS (what the viewer must recognise)

- **The urgent fix:** the real terminal line `hamilton add "URGENT: …" --priority critical` and HAMILTON's real answer.
- **The 1202 light:** the real "1202 FULL" warning light on Crew's HAMILTON page. When it's re-drawn as a bug, it's a DSKY-amber VT323 box labeled "PROG ALARM 01202".
- **The switch:** the real Crew chat line "Save your work and switch to Task 13".
- **Margaret Hamilton:** the real 1969 photo of her beside the printed listings (public domain), and her name and dates in a lower third.
- **The real DSKY:** NASA's photo of an Apollo DSKY, and the labeled diagram with the PROG light ringed. Then the game's DSKY reads as a copy of the real one. Credits in `hyperframes/hamilton-news/assets/stills/CREDITS.md`.
- **The 1969 code:** a real line from the Lineage panel, `CCS NEWJOB … SEE IF A JOB OF HIGHER PRIORITY IS PRESENT, AND IF SO, CHANGE JOBS.`

## MOTION

- **Enter:** `power3.out`, 15 frames. Titles pop with `back.out(2)`, 18 frames.
- **Exit:** hard cut, as in 1970 broadcast. Wipes only between segments: a 12-frame horizontal bar wipe in the four stripe colours.
- **Camera on screen captures:** one slow push per shot, `power1.inOut`, at most 1.0× to 1.35× over the shot. No pans while text is being read.
- **Lower thirds** slide in from the left in 15 frames and hold. They never move while being read.
- **Alarm bugs** blink with `steps(1)` at 4 Hz for 1.5 s, then hold on.
- Something new every 2–4 s. One hero move per shot.

## FOOTAGE FOR SHOTS 1 AND 4 (Dec 4)

The real switch was filmed as two synced recordings of take 8, not a Crew chat window (the agent ran unattended, `kirocrew chat --headless`):

- left: the real terminal, filmed by VHS: `hamilton add …` and its answer, then `hamilton status` showing Agent A on Task 13 and Task 14 "paused, resumes from 'Wrote notes/4.txt'" (`c4-terminal-take8.mp4`);
- right: the live job board on Crew's HAMILTON at the same moment: the 1202 alarm, "Agent A paused … to take …", the fix done, the notes picked up from saved progress (`c5-live-board-take8.mp4`).

Captions: shot 1 "Real HAMILTON in Kiro Crew · a real Kiro agent, running unattended". Shot 4 "Real Kiro Crew agent · live HAMILTON board · sped up 2×". Pronunciation note: the narration files spell Kiro as "Keero" so the voice says it right; the words on screen always say Kiro.

## TIMING (set by the real narration, Dec 3)

| Shot | Start | End | Voice clip | Voice length |
| --- | --- | --- | --- | --- |
| 1 Bulletin | 0:00.0 | 0:14.3 | vo01-bulletin (starts at 1.5 s) | 12.3 s |
| 2 Title | 0:14.3 | 0:19.5 | vo02-title | 3.2 s |
| 3 The problem | 0:19.5 | 0:38.5 | vo03-problem | 18.6 s |
| 4 The fix, in full | 0:38.0 | 0:59.5 | vo04-switch | 19.8 s |
| 6 Special report | 0:59.5 | 1:39.0 | vo06a, NASA 1202 clip (6.0 s), vo06b | 11.4 + 6.0 + 19.6 s |
| 7 The proof | 1:39.0 | 2:05.5 | vo07-proof | 25.6 s |
| 8 Built with Kiro | 2:05.5 | 2:28.5 | vo08-kiro | 22.4 s |
| 9 Try it | 2:28.5 | 2:40.0 | vo09-try | 10.7 s |
| 10 Sign-off | 2:40.0 | 2:53.0 | vo10-signoff | 12.7 s |
| 11 Tribute | 2:53.0 | 3:00.0 | none; "The Eagle has landed" | 7.2 s |

The frame ranges in the shot tables below were written before the voice existed. Where they disagree, this table wins. Each shot's inner beats keep their order and scale to fit.

## SHOTS

Narration is the anchor voice (Gemini TTS, see `production-plan.md`). Numbers are written the way they should be said.

### 1. BULLETIN: the project working (0:00–0:14, frames 0–420)

| Frames | Picture | Words on screen | Sound |
| --- | --- | --- | --- |
| 0–45 | Colour bars, then a slate drops in: "HAMILTON · NEWS BULLETIN" | "BULLETIN" | Music sting (if any), else a 1 kHz tone for 0.5 s |
| 45–150 | **Real terminal (C4):** `hamilton add "URGENT: …" --priority critical` typed, then the real answer appears. Split screen, right half: **Crew HAMILTON page (C6)**, the 1202 FULL light turns on at frame ~120. | Lower third: "Real HAMILTON · Kiro Crew" | VO line 1 |
| 150–360 | **Real Crew chat (C5), sped up 3×.** Push in on "Save your work and switch to Task 13" (held 2 s), then the agent writing `notes/fix.txt`. | Lower third: "Real Kiro Crew agent · sped up 3×" | VO line 1 continues |
| 360–420 | Freeze on the fix written. Mustard bug: "SWITCHED · NOTHING LOST" | "SWITCHED · NOTHING LOST" | |

**VO 1 (about 28 words):** "This is a HAMILTON bulletin. An urgent fix has just come in, and every AI agent is busy. HAMILTON raises a twelve-oh-two. The agent saves its work, and switches."

**QA:** at 0:10 (frame 300) a real product screen is on screen and something is visibly happening.

### 2. TITLE (0:14–0:22, frames 420–660)

Sunburst card, brown rays rotating 40° over the shot. "HAMILTON" in Shrikhand at 220 px, then "THE 2 A.M. REPORT" in Righteous at 64 px. The four-stripe band is 84 px tall, 70 px from the bottom.

**VO 2:** "Good evening. Here is tonight's report."

### 3. THE PROBLEM (0:22–0:40, frames 660–1200)

- 660–840: **Front door (C1)**, slow push on the story box.
- 840–1200: **Board replay, "Without HAMILTON" (C2)**: push in on "Task 13 is still waiting, behind … other tasks". Lower third: "Recorded demo · scripted agents".

**VO 3 (about 37 words):** "You're running three Kiro agents overnight. One is halfway through a routine refactor when a security fix comes in. Without a scheduler, the fix waits in line behind the routine work, and a crashed agent starts over."

### 4. THE FIX, IN FULL (0:40–1:05, frames 1200–1950)

- 1200–1800: **The same real Crew take (C5)**, the whole switch at 3×: the switch message, the fix, then the agent going back to its old task and skipping the note it saved. Split screen with the HAMILTON page. Lower third: "Real Kiro Crew agent · sped up 3×".
- 1800–1950: Card: "1 SAVED STEP · 0 REPEATED" (mustard on the 0).

**VO 4 (about 50 words):** "That was a real Kiro agent, running in Kiro Crew. Its instructions never mention the fix. It saves a step, and HAMILTON's answer tells it to switch. It writes the fix, then goes back to its old task, and skips the step it already saved."

### 5. THE CRASH: dropped (Dec 3)

Cut to keep the film under 3:00 once the real voice lengths were known. It was the weakest proof (scripted agents); the real Crew switch already shows nothing lost. The 200 s vs 640 s numbers stay on the site and on Devpost.

### 6. SPECIAL REPORT: MARGARET HAMILTON (0:59.5–1:39.0, 39.5 s)

| Frames | Picture | Words on screen | Sound |
| --- | --- | --- | --- |
| Beat | Picture | Words on screen | Sound |
| --- | --- | --- | --- |
| 0.0–2.0 s | Segment card: "SPECIAL REPORT" in Shrikhand on red `#c8442f`, the bar wipe in | "SPECIAL REPORT" | |
| 2.0–8.0 s | **The 1969 photo** of Margaret Hamilton beside the listings, slow push 1.0× to 1.15× toward her face. Lower third: "MARGARET HAMILTON · 1936–2026". | name and dates | VO 6a starts |
| 8.0–13.4 s | **The NASA DSKY photo** (`stills/dsky-photo-nasa.jpg`), slow push toward the PROG light, on the words "Apollo's on-board computer". Lower third: "The Apollo computer's display and keyboard (DSKY)". Small credit: "NASA / Dennis Taylor. Public domain." | | VO 6a ends |
| 13.4–16.4 s | **NASA descent film**, alarm bug "PROG ALARM 01202" blinks. Caption: "NASA 16 mm descent film and air-to-ground audio, July 20, 1969. Public domain." | | **Real NASA audio** `apollo11-1202.mp3`: "Program alarm." |
| 16.4–19.4 s | **The game's DSKY (C9):** PROG light on, VERB 05 NOUN 09 keyed, **01202** in green. Caption: "Mission Desk, the HAMILTON game". | | the same NASA clip: "It's a 1202." |
| 19.4–24.0 s | **The DSKY diagram**, cropped to the lights and displays, with a mustard ring on the **PROG** light and its label "Program condition light". Credit: "Diagram: Oona Räisänen and NASA. Public domain." | "PROG LIGHT = ALARM" | VO 6b starts: "…that computer was overloaded…" |
| 24.0–33.0 s | **The command-module photo** (1969, smiling in the seat). Lower third: "Coined the term 'software engineering'". | | VO 6b continues |
| 33.0–39.5 s | Back to the listings photo, held. | | VO 6b ends: "She died this September, at ninety." |

The special report stays 39.5 s; nothing else moves. The descent film gets 3 s instead of 6.

**VO 6a (about 20 words):** "Special report. In nineteen sixty-nine, Margaret Hamilton led the MIT team that wrote the software for Apollo's on-board computer."

**VO 6b (about 30 words):** "Minutes before Apollo 11 landed, that computer was overloaded. Her software dropped the less important jobs and kept steering. She coined the term software engineering. She died this September, at ninety."

**Facts used:** only those already checked on the About page (Wikipedia, read Dec 2–3): she led the team, directed the Software Engineering Division at the MIT Instrumentation Laboratory, coined "software engineering", and died September 30, 2026, aged 90. Photo credits go on screen and in the YouTube description: "Draper Laboratory, 1969; restored by Adam Cuerden. Public domain." and "NASA. Public domain."

### 7. THE PROOF (1:41–2:05, frames 3030–3750)

- 3030–3510: **Referee (C7):** the "What this page is for" box (1.5 s), Play, the alarm register at 01202 (mustard ring on it), then the scoreboard. Caption: "Recorded runs of Luminary 099 in an emulator. The 1202 came from a flood of key presses, not the radar."
- 3510–3750: **Lineage panel (C8):** push in on `CCS NEWJOB … SEE IF A JOB OF HIGHER PRIORITY IS PRESENT, AND IF SO, CHANGE JOBS.` Lower third: "INTERPRETER.agc, lines 81–82 · Apollo 11, 1969".

**VO 7 (about 50 words):** "Is that really what Apollo did? We ran the real Apollo 11 lander software in an emulator, overloaded it until it raised its own twelve-oh-two, and scored HAMILTON against it. Every call matches but one, which differs on purpose. And each rule points to the exact nineteen sixty-nine line it comes from."

### 8. BUILT WITH KIRO (2:05–2:27, frames 3750–4410)

- 3750–4080: Five real code cards, about 2 s each (C10): a spec beside its property test, `product.md` ("Never fake a result"), the failing-tests hook, Kiro's code reviewer findings, `kirocrew app install`. Each shows its file path in VT323.
- 4080–4410: Stat card in the test's tile style: **15** specs, **24** property tests, **9** hooks, **22** code-review fixes. Then a strip below: "Kiro IDE · Kiro Crew · Kiro CLI".

**VO 8 (about 47 words):** "Kiro built every piece: fifteen specs, and twenty-four property tests. Steering kept it honest, and hooks rerun the nineteen sixty-nine check whenever the engine changes. Kiro's code reviewer found twenty-two issues, and we fixed them all. It runs in the Kiro IDE, Crew, and CLI."

### 9. TRY IT (2:27–2:43, frames 4410–4890)

Cream card. Three VT323 lines appear one by one, each with a Righteous label:

- "Connect your agents": `kiro-cli mcp add --name hamilton --url http://localhost:4141/mcp`
- "File urgent work": `hamilton add "Fix the login bug" --priority critical`
- "Or in Kiro Crew": `kirocrew app install …/hamilton-crew-app`

**VO 9 (about 27 words):** "If you run AI agents, try it. One MCP command connects them. One HAMILTON command files urgent work. Or install the Kiro Crew app."

### 10. SIGN-OFF (2:43–2:57, frames 4890–5310)

Ink card. "HAMILTON" in Shrikhand at 190 px, then the promise in Righteous at 44 px, word for word: **"Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost."** Then in VT323: `hamilton-green-five.vercel.app` and `github.com/tmoody1973/hamilton`. A small line: "Named for Margaret Hamilton." Iris-out over the last 24 frames.

**VO 10:** "Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost. That's the report. Good night."

**Sound:** the narration only. The Eagle clip moves to the tribute.

### 11. TRIBUTE: MARGARET HAMILTON (2:53–3:00, 7 s)

The last image of the film. No narration.

- **Picture:** the 2016 Medal of Freedom photo (`stills/hamilton-medal-of-freedom.jpg`), President Obama placing the medal on her. A slow push from 1.0× to 1.1× toward her face over the whole shot. Full CRT look.
- **Words** (Righteous, cream on a 70 % ink band across the lower fifth, appearing at 1.0 s and holding):
  - "MARGARET HAMILTON · 1936–2026" (Righteous, 44 px)
  - "The mother of software engineering." (Shrikhand, 64 px, mustard; an honorific, as on a news sign-off)
  - "She gave the field its name. Thank you." (Righteous, 34 px; the sourced fact: she coined the term "software engineering", Wikipedia, read Dec 4)
- **Sound:** the real NASA "…Tranquility Base here. The Eagle has landed." (7.2 s), from the start of the shot.
- **Credit** (small, bottom right): "Photo: The White House, 2016. Public domain."
- **End:** a 24-frame iris-out to black on the last second.

## Narration total

About 330 words, 155.9 s of voice after shortening pauses and an 8% speed-up (pitch kept). The NASA 1202 clip, the opening slate and the scene gaps fill the rest. If the voice clips run long, shots stretch to fit, and the fallback cuts in `production-plan.md` apply.

## BANNED

- The HyperFrames defaults: a dark void with small floating elements; glow, bloom, neon, lens flares, particles; purple or blue gradients, glass cards; everything centred; everything fading and sliding up at once; text that moves while it's read; corner labels, HUD decoration; a logo docked in a corner.
- **Redrawing the product.** No fake UI, no mocked chat, no invented terminal output.
- Any claim not in `script.md`'s "Things not to say" rules: no "the Apollo software is running right now", no "works with any agent", no "a real agent crashed and resumed".
- Imitating a real network's theme music, logo or a real anchor's voice or sign-off.
- Old numbers: 13 specs, 22 property tests, 7 hooks.
- The NASA logo, or anything suggesting NASA endorses this.
- Type under 28 px for anything that must be read. Full-strength CRT on product screens.

## QA (frames to check after the first render)

| Frame | Must show |
| --- | --- |
| 300 (0:10) | A real product screen, with the switch visibly happening |
| 135 | The 1202 FULL light on, and the terminal answer readable |
| 270 | "Save your work and switch to Task 13" readable |
| 600 | Title card, "HAMILTON" fully landed, not moving |
| 1050 | "Task 13 is still waiting…" readable, and the "scripted agents" caption |
| 1700 | The agent back on its old task; "sped up 3×" caption |
| 2450 | Margaret Hamilton's photo, her name and dates readable |
| 1:07–1:12 and 1:18–1:23 | The NASA DSKY photo with its credit, then the diagram with the PROG light ringed |
| 2700 | The descent film with the 01202 bug, and the NASA credit caption |
| 3400 | The Referee scoreboard readable |
| 3650 | The `CCS NEWJOB` line readable |
| 4300 | The stat card: 15, 24, 9, 22 |
| 4700 | All three commands readable |
| 2:50 | The promise, word for word |
| 2:57 | The tribute: the Medal of Freedom photo, her name and dates, "The mother of software engineering." and "Thank you." readable |
| every product shot | Light CRT only; text sharp at 1080p |
