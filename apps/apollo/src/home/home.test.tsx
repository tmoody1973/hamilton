import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "./Home.js";

describe("the front door", () => {
  const html = renderToString(<Home />);

  it("says what HAMILTON is and offers three ways in", () => {
    expect(html).toContain("HAMILTON is a scheduler your AI agents check in with.");
    for (const door of ["Watch it work", "Use it", "Play Mission Desk"]) expect(html).toContain(door);
    expect(html).toContain('href="#/desk"');
    expect(html).toContain('href="#/use"');
  });

  it("gives the three steps with real commands", () => {
    expect(html).toContain("pnpm hamilton serve");
    expect(html).toContain("http://localhost:4141/mcp");
    expect(html).toContain("hamilton add");
    expect(html).toContain("hamilton status");
  });

  it("quotes the promise word for word", () => {
    expect(html).toContain("Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost.");
  });
});
