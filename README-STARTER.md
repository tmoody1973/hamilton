# HAMILTON starter pack for Kiro

Unzip this at the root of your new `hamilton` repo. It adds a `docs/` folder that Kiro reads before it builds anything.

## What's inside

| File | What it's for |
| --- | --- |
| `HANDOFF.md` | Read first. The plan, the ground rules, the two tests, the schedule and how to get the most out of Kiro. |
| `docs/brief.md` | The source of truth: what HAMILTON is, the promise, the MCP tools, the requirements, the eight properties, both apps and the rules. Kiro generates steering and specs from this. |
| `docs/kiro-prompts.md` | Every prompt to paste into Kiro, in build order, week by week. |
| `docs/apollo-facts.md` | Checked Apollo 11 facts, quotes, code lines and sources for App 1. |
| `docs/mockups/*.png` | Pictures of the six mockup screens. Attach them in Kiro chat when building the dashboard and App 1. |
| `docs/mockups/mission-desk/*.png` | The three Mission Desk screens. Attach them when building the Mission Desk. |
| `docs/spec01-trial-prompt.md` | A one-hour test of the SPEC-01 hardware-style controls, including a license check. |
| `docs/video-plan.md` | The video, scene by scene. |
| `docs/mockups/*.dc.html` | The mockup markup, for reference only (it needs the design canvas to render properly). |

## First steps

1. Create the public GitHub repo with an MIT or Apache 2.0 license, clone it, and open it in Kiro.
2. Unzip this pack and move its contents to the repo root, so `HANDOFF.md` and `docs/` sit at the top level.
3. Clone https://github.com/chrislgarry/apollo-11 into `reference/apollo-11`.
4. In Kiro, click "Generate Steering Docs."
5. In Kiro chat, type: "Read HANDOFF.md and docs/brief.md. Update the steering docs you just generated to match them. Then do sections 3 and 3b of the handoff, and show me today's row of the schedule in section 6."

The day-by-day schedule is in `HANDOFF.md` section 6. It runs two tracks at once, each in its own Kiro session and git branch.

## Notes

- These are planning documents written during the hackathon, not code. Mention them in your submission's disclosures as design docs.
- Keep `docs/` and `.kiro/` committed. Never add `.kiro` to `.gitignore`.
- The full concept write-up, build guide and 1969 explainer are Claude Docs. If you want them in the repo too, export each one as Markdown into `docs/`.
- You can delete this README-STARTER.md file after unzipping.
