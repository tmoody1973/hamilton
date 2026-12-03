#!/bin/sh
# Builds the static demo site judges can open with no server:
#   /          the front door (Mission Desk at /#/desk, the Referee at /#/referee)
#   /board/    the job board, playing the recorded App 2 run (scripted agents)
# Output: dist/site. Deployed with: cd dist/site && vercel deploy --prod
set -eu
cd "$(dirname "$0")/.."
VITE_REPLAY_URL="/board/?replay=./recordings/app2-demo.json" pnpm --filter apollo build
pnpm --filter dashboard build
rm -rf dist/site && mkdir -p dist/site/board
cp -R apps/apollo/dist/. dist/site/
cp -R packages/dashboard/dist/. dist/site/board/
cat > dist/site/vercel.json <<'JSON'
{ "trailingSlash": true, "headers": [{ "source": "/(.*)", "headers": [{ "key": "X-Content-Type-Options", "value": "nosniff" }, { "key": "Referrer-Policy", "value": "no-referrer" }] }] }
JSON
echo "Built dist/site"
