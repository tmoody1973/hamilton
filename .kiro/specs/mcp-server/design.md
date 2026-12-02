# Design: mcp-server

- `service.ts`: Node `http` server with hand-written routing. `/mcp` runs the MCP SDK's stateless Streamable HTTP transport: a new `McpServer` and transport per request, all calling the one `Hamilton` instance. Stateless is safe because identity is the `agent` argument, not a session.
- `tools.ts`: the four tools with zod input schemas. Each result is one plain-English sentence plus the structured result as JSON in a second text item.
- `/save-point` turns the step text into a stable id (lowercase, hyphens) so repeating a commit message is a no-op.
- Extra routes can be added (SimSup) through `extraRoutes`.
- Bound to 127.0.0.1 so the board is not reachable from the network. CORS is open because the dashboard runs on another local port.

## Tests (`service.test.ts`, real MCP client over HTTP)
Four tools listed; the save/crash/where-was-I loop; refused save; 1105; two agents share one board; the interrupt line end to end; git hook save point; bad requests; SSE stream; mode switch; alarm reference.

## Not covered
Authentication. The service is local only. Anyone who can reach localhost can use it.
