# Crew App: requirements

HAMILTON packaged as a Kiro Crew app (`apps/crew-app`, published as `hamilton-crew-app`). Format from kiro.dev/docs/crew/apps/manifest and the `kirocrew app init` scaffold of Crew 0.14.1.

1. WHEN the app is enabled THE SYSTEM SHALL start the HAMILTON service as the app's backend on a fixed port Crew allows (9141) and keep its board in the app's own data folder.
2. THE app SHALL give Crew agents HAMILTON's four tools through an MCP entry, and SHALL include a check-in skill and three agents (A, B, C) that use them.
3. THE app SHALL add a HAMILTON page to the Crew dashboard showing the promise, counts, warning lights driven only by the live board, the latest alarm, the job board and the activity log.
4. THE page SHALL only read the board. Nothing the page can reach changes it.
5. WHEN the app is updated THE board SHALL survive.
6. THE app SHALL add one Cmd+K command that starts a HAMILTON check-in.
7. THE app SHALL NOT need every third-party app to be trusted; it is trusted by name.
