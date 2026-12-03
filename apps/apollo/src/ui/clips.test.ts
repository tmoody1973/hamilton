import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CLIP_CREDIT, CLIPS } from "./clips.js";

const pub = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public");
describe("Apollo 11 voice clips", () => {
  it("every clip file exists, is small, and has a transcript caption and mission time", () => {
    for (const c of Object.values(CLIPS)) {
      const f = join(pub, c.src.replace("./", ""));
      expect(existsSync(f), c.src).toBe(true);
      expect(statSync(f).size).toBeLessThan(80_000);
      expect(c.lines.length).toBeGreaterThan(0);
      expect(c.get).toMatch(/^102:\d\d:\d\d$/);
    }
  });
  it("credits NASA and the source, and says public domain", () => {
    expect(CLIP_CREDIT).toContain("NASA");
    expect(CLIP_CREDIT).toContain("public domain");
    expect(CLIP_CREDIT).toContain("Apollo Lunar Surface Journal");
  });
  it("uses NASA's transcript wording for the famous lines", () => {
    expect(CLIPS.alarm1202.lines.at(-1)!.said).toBe("It's a 1202.");
    expect(CLIPS.goOnThatAlarm.lines[0]!.said).toContain("We're Go on that alarm.");
    expect(CLIPS.eagleHasLanded.lines[0]!.said).toContain("The Eagle has landed.");
  });
});

describe("real recordings in the voice loop", () => {
  it("exist only for the alarms that sounded during the Apollo 11 landing", async () => {
    const { realClipFor } = await import("./clips.js");
    expect(realClipFor(1202)).toBe("alarm1202");
    expect(realClipFor(1201)).toBe("alarm1201");
    for (const code of [1203, 1204, 1105, 1107]) expect(realClipFor(code)).toBeNull();
  });
});
