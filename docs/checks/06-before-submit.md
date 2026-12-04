# Check 6: before you press Submit (15 minutes)

**Deadline: Thursday, December 4, 2026, 2:00 pm Pacific = 4:00 pm Central.** Aim to submit by about 2:00 pm Central, because Devpost can be slow near the deadline.

## The video
- [ ] The file is `~/Desktop/hamilton-video/hamilton-final-draft3.mp4` (2:59.4, under the 3-minute limit; judges don't have to watch past 3:00).
- [ ] Uploaded to YouTube and set to **Public** (not Unlisted or Private). Thumbnail: `~/Desktop/hamilton-video/youtube-thumbnail.jpg`.
- [ ] Open the YouTube link in a private browser window to make sure it plays without signing in.
- [ ] The description says: "Narration: AI voice (Gemini TTS). Music: AI-generated (Google Lyria)." and credits the NASA film, audio and photos. The credits are in `hyperframes/hamilton-news/CREDITS.md` and `assets/stills/CREDITS.md`.
- [ ] No NASA logo, no third-party music (the music is AI-generated for this video).

## The Devpost form

Copy the text from `docs/devpost-submission.md`, section by section.

- [ ] **Project name and tagline** filled in. Thumbnail: `~/Desktop/hamilton-video/devpost-thumbnail.jpg` (3:2).
- [ ] **Category:** Resurrection. **Bonus prize:** Best Kiro Crew App.
- [ ] **Links:** the site, the GitHub repo and the Crew app repo:
  - https://hamilton-green-five.vercel.app
  - https://github.com/tmoody1973/hamilton
  - https://github.com/tmoody1973/hamilton-crew-app
- [ ] **Video link** pasted.
- [ ] **Testing instructions:** paste the section "Testing instructions (for judges)". Replace `<TOKEN>` with the real token. Show it with:

  ```bash
  cat ~/.config/hamilton/write-token
  ```

- [ ] Check that the testing instructions field is visible **to judges only**. If Devpost shows it publicly, don't paste the token. Write "Token available on request" instead, and tell Kiro.
- [ ] **"Built with"** list pasted.
- [ ] The repo is **public** and has the **MIT license** (it does), and the `.kiro` folder is in the repo (it is).

## Last look

- [ ] Open the site once more: https://hamilton-green-five.vercel.app/
- [ ] Open the live board: https://hamilton-green-five.vercel.app/board/?api=https://hamilton.moodyco.dev
- [ ] Press **Submit**, then open your Devpost project page and check it shows as submitted.

## After judging (put a reminder in your calendar)

- [ ] Rotate the HAMILTON write token in Coolify (`HAMILTON_WRITE_TOKEN`), then redeploy.
- [ ] Revoke Coolify API tokens 3 and 4: Coolify dashboard → Keys & Tokens → API Tokens → Revoke.

## Questions (send your answers to Kiro)

1. Is the testing instructions field judges-only? (yes / no / not sure)
2. Did the YouTube link play in a private window? (yes / no)
3. Did Devpost ask for anything not covered in `docs/devpost-submission.md`? What?
4. Submitted? What time?
