# SPEC-01 trial prompt

A one-hour, throwaway test of the SPEC-01 hardware components (https://spec-01.vercel.app/) before using them for HAMILTON's controls. Paste the block below into Kiro chat as one message, with the HAMILTON repo open. Use regular chat, not a spec.

The mockup it refers to is `docs/mockups/mission-desk/03-restart-keypad.png`.

```text
Run a one-hour trial of the SPEC-01 hardware components. This is a spike:
work only in spikes/spec01-trial/, and treat everything in it as throwaway.
Do not touch packages/ or apps/.

Step 1: Read before installing anything.
Open https://spec-01.vercel.app/ and its docs. Find and write down:
- the exact install command for its shadcn registry
- the full list of components
- what it requires (React version, Tailwind version, anything else)
- the license, and a link to the source repo
If you cannot find a license, STOP after this step, install nothing, and tell
me. Do not guess a license.

Step 2: Install only two components.
In a fresh Vite + React + Tailwind app inside spikes/spec01-trial/, install
only the key (button) component and the LCD (readout) component. Note which
files were copied into the project and where.

Step 3: Build one screen.
Build the keypad from docs/mockups/mission-desk/03-restart-keypad.png (the
"RESTART / program entry" screen):
- an LCD line that starts as "V37 _ _"
- keys: VERB, NOUN, +, -, 0 to 9, CLR, ENTR, KEY REL, RSET, PRO
- typing VERB 3 7 ENTR 6 5 ENTR fills the line and then shows "ACCEPTED"
- CLR clears the last entry
No engine, no server. Local state only.

Step 4: Check four things and record the result of each.
1. Keyboard: can I complete the whole sequence without a mouse, with a
   visible focus ring on every key?
2. Screen reader: does each key announce its name, and does the LCD line
   announce when it changes?
3. Phone width (390px): are the keys at least 44px tall and wide, with no
   sideways scrolling?
4. Sound and haptics: are they off by default, and is there one visible
   switch to turn them on?

Step 5: Report in plain English, in spikes/spec01-trial/REPORT.md.
- License: name it, quote the line, link it. Say whether it allows use in an
  open-source hackathon entry.
- The install command you used.
- Pass or fail for each of the four checks, with what you saw.
- Anything you had to change in the copied component files to make it work.
- Your recommendation: use SPEC-01 for all controls, use it for some, or
  don't use it. One paragraph.

Rules: never fake a result. If something didn't work, say so. Stop at one
hour even if unfinished and report where you got to. Add one dated line to
docs/build-log.md saying what this trial found.
```

## What to read first in the report

1. The license line. If it is missing or unclear, don't use the components.
2. The keyboard and screen-reader results.

## If the trial passes

- Add a steering file, `.kiro/steering/ui-components.md`: "Controls come from SPEC-01 in `components/ui/`. Never hand-build a button, switch or readout. Paper elements (alarm record, rulebook, bulletin) are custom."
- Add a hook: when a dashboard file is saved, check that it uses no raw `<button>` outside `components/ui/`.
- Say in the write-up: "Controls from SPEC-01; everything else built in Kiro during the contest."
