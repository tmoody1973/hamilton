# HAMILTON Power for Kiro

For Kiro IDE and CLI users who are not on Kiro Crew (Crew users install `tmoody1973/hamilton-crew-app` instead).

It bundles the MCP entry for a HAMILTON service at `http://localhost:4141/mcp`, the `hamilton-checkin` skill, and a steering rule.

1. Start HAMILTON: `pnpm hamilton serve` in the HAMILTON repo (or use a hosted one and change the URL in `mcp.json`; add `"headers": { "Authorization": "Bearer ${HAMILTON_TOKEN}" }` if it needs a write token).
2. Install: IDE, Powers panel, Add Custom Power, Import power from a folder, pick this folder. CLI: `kiro-cli powers install <path to this folder>`.
