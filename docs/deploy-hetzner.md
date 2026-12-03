# Deploy HAMILTON to the Hetzner server (through Coolify)

The server already runs Coolify, whose Traefik proxy owns ports 80 and 443 and gets HTTPS certificates. HAMILTON goes in as one more Coolify app. Do not install Caddy or nginx on the host: they would fight Traefik for the same ports.

What gets hosted: the HAMILTON service (MCP, board, live event stream). The game and the replay dashboard are static pages and go elsewhere (see the end).

## Before you start

1. **Pick a subdomain**, for example `hamilton.example.com`. Use a domain you own: some home and office network filters (for example the CUJO filter in Spectrum routers) block `*.sslip.io` addresses outright. Deployed Dec 3, 2026 at `https://hamilton.moodyco.dev`, through Coolify's API.
2. **Add a DNS record**: type `A`, name `hamilton`, value `49.13.73.134` (the address in your `hetzner` SSH alias; it is in Hetzner's Falkenstein range, so it is very likely the public IP; confirm it is the one the server answers on). Wait until `dig +short hamilton.example.com` shows it.
3. **Make a write token** and keep it in your password manager:
   ```bash
   openssl rand -base64 24
   ```
   It must be at least 16 characters. Anyone who has it can change the board. Reading the board needs nothing.

## Create the app in Coolify

Steps follow Coolify's Dockerfile guide (https://coolify.io/docs/applications/build-packs/dockerfile). Labels may differ slightly in your version (4.7.10 at the time of writing).

1. Open a project and environment, then **+ New** and choose a **public repository**.
2. Paste `https://github.com/tmoody1973/hamilton`, choose branch `main`, and select **Check Repository**.
3. Build pack: **Dockerfile**. **Base Directory** `/`. **Dockerfile Location** `/Dockerfile`.
4. **Ports Exposes**: `4141`. (The image already listens on `0.0.0.0`, which the proxy needs.)
5. **Domains**: `https://hamilton.example.com`.
6. **Environment variables** (mark the token as secret):

   | Name | Value |
   | --- | --- |
   | `HAMILTON_WRITE_TOKEN` | the token you made |
   | `HAMILTON_RESET_AFTER_IDLE_MIN` | `30` (clear the board after 30 idle minutes; `0` turns it off) |
   | `HAMILTON_CAPACITY` | `3` |

7. **Persistent storage**: add a volume with destination `/data`. The SQLite board lives there.
8. Under resource limits, cap memory at about 256 MB so a bug here can never starve your other apps.
9. **Deploy**, and watch the build log. The image is about 350 MB and builds in a couple of minutes.

The image refuses to start without `HAMILTON_WRITE_TOKEN`, so a missing token shows up as a failed start in the log, not as an open server.

## Check it from your laptop

```bash
URL=https://hamilton.example.com
curl -s $URL/health                                   # {"ok":true}
curl -s -o /dev/null -w '%{http_code}\n' -X POST $URL/tasks -d '{}'      # 401: writes need the token
curl -s -X POST $URL/tasks -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"id":"1","title":"hello","priority":"normal"}'                    # ok
curl -s $URL/board | head -c 200                                         # anyone can read it
```

## Point things at it

- **Kiro agents (MCP)**: the URL is `https://hamilton.example.com/mcp`, with the header `Authorization: Bearer <token>`. Kiro's `mcp.json` accepts `headers` for URL servers, but that is **unverified here**: try it, and if it does not take, use the hook scripts below.
- **Hook scripts** (`ask-hamilton.mjs`, `save-point.mjs`): set `HAMILTON_URL=https://hamilton.example.com` and `HAMILTON_TOKEN=<token>` in the environment. They send the token only as a header and never print it.
- **Dashboard (live view)**: build it with `VITE_API_URL=https://hamilton.example.com`. Visitors see the board and cannot change it. You, the operator, open the dashboard with `#token=<token>` after the address; the token stays in the browser's memory and is removed from the address bar at once, and SimSup's buttons appear.
- If the live board is empty, the dashboard offers the recorded demo.

## Running it

- **Logs**: Coolify, the app's **Logs** tab.
- **Rotate the token**: change `HAMILTON_WRITE_TOKEN` in Coolify and redeploy. Old tokens stop working at once.
- **Clear the board now**: restart the app, or let the idle reset do it. (The board is a demo; losing it costs nothing.)
- **Backups**: not needed for a demo. If you want one, copy `hamilton.db` out of the `/data` volume.
- **Take it down**: stop or delete the app in Coolify. Nothing else on the server is touched.

## What is and is not protected

- Anyone on the internet can read the board and watch live updates (capped at 100 watchers).
- Nothing that changes the board works without the token, including the MCP endpoint and SimSup. This is tested (`packages/hamilton-mcp/src/auth.test.ts`).
- There is no per-address rate limit. A flood of reads is bounded by the watcher cap and the small memory limit; if that is not enough, add a Traefik rate-limit middleware in Coolify.
- The token travels in a header over HTTPS. Do not paste it into a URL, a screenshot, or the repo.

## The web pages

The game (`apps/apollo`) and the dashboard (`packages/dashboard`) are static builds: `pnpm --filter apollo build` and `pnpm --filter dashboard build`. Host them anywhere that serves files. The game's "Now watch HAMILTON do it" button uses `VITE_REPLAY_URL`, so set it to the hosted dashboard's replay address when you build.
