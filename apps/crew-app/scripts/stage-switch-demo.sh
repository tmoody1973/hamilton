#!/bin/sh
# Stage the "switch" take for filming in Kiro Crew. Clears HAMILTON's board in Crew, sets one agent slot,
# and gives Agent A a routine task with an urgent fix right behind it, so the urgent fix is reserved for Agent A.
# Then start hamilton-agent-a with the prompt printed at the end. Nothing in the prompt mentions the urgent work:
# the agent learns about it only from HAMILTON's answer to save_progress.
# Usage: sh scripts/stage-switch-demo.sh [--cli] [base-url]   (default http://127.0.0.1:9141; set HAMILTON_TOKEN if one is set)
#   --cli  leave the urgent task out, so you can file it on camera with `hamilton add` (the command is printed).
set -eu
CLI=0; [ "${1:-}" = "--cli" ] && { CLI=1; shift; }
BASE="${1:-http://127.0.0.1:9141}"
AUTH=""; [ -n "${HAMILTON_TOKEN:-}" ] && AUTH="Authorization: Bearer $HAMILTON_TOKEN"
post() { curl -fsS -X POST "$BASE$1" -H 'content-type: application/json' ${AUTH:+-H "$AUTH"} -d "$2" >/dev/null; }
mcp() { curl -fsS -X POST "$BASE/mcp" -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' ${AUTH:+-H "$AUTH"} \
  -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"$1\",\"arguments\":$2}}" >/dev/null; }
post /reset '{}'
post /capacity '{"capacity":1}'
post /tasks '{"id":"14","title":"Write three release notes: notes/1.txt, notes/2.txt, notes/3.txt, saving progress after each","priority":"can_wait"}'
mcp next_task '{"agent":"Agent A"}'
if [ "$CLI" = 1 ]; then
  echo "Staged: Agent A holds task 14. No urgent task yet."
  echo "On camera, file the urgent fix from the HAMILTON folder:"
  echo "  HAMILTON_URL=$BASE pnpm -s hamilton add \"URGENT: write notes/fix.txt saying the login fix is in\" --priority critical --id 13"
  echo "  HAMILTON_URL=$BASE pnpm -s hamilton status"
  echo "Then open a chat with hamilton-agent-a in an empty folder and send:"
else
  post /tasks '{"id":"13","title":"URGENT: write notes/fix.txt saying the login fix is in","priority":"critical"}'
  echo "Staged: Agent A holds task 14; urgent task 13 is reserved for Agent A (alarm 1202 is on the board)."
  echo "Now open a chat with hamilton-agent-a in an empty folder and send:"
fi
echo "  Start your session the way the hamilton-checkin skill says. Your HAMILTON agent name is Agent A. Work in this folder; it is not a git repo, so skip commits."
echo "Afterwards, put the slot count back:  curl -X POST $BASE/capacity -H 'content-type: application/json' -d '{\"capacity\":3}'"
