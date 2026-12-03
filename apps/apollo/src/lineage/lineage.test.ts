import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CAVEAT_LINES, LINEAGE, LINEAGE_CAVEAT, githubLink, type ApolloLine } from "./lineage.js";

const SOURCE = join(__dirname, "..", "..", "..", "..", "reference", "apollo-11", "Luminary099");
const fileLines = (file: string): string[] => readFileSync(join(SOURCE, file), "utf8").split(/\r?\n/);

const check = (file: string, lines: ApolloLine[]) => {
  const src = fileLines(file);
  for (const l of lines) expect(src[l.n - 1], `${file}:${l.n}`).toBe(l.text);
};

describe("the lineage panel quotes the 1969 code exactly", () => {
  for (const row of LINEAGE) {
    it(`${row.id}: ${row.file} ${row.lines.map((l) => l.n).join(", ")}`, () => check(row.file, row.lines));
  }
  it("the caveat's WAITLIST citation", () => check(CAVEAT_LINES.file, CAVEAT_LINES.lines));

  it("links to the same lines on GitHub", () => {
    const r = LINEAGE.find((x) => x.id === "1202")!;
    expect(githubLink(r)).toBe("https://github.com/chrislgarry/Apollo-11/blob/master/Luminary099/EXECUTIVE.agc#L207-L208");
  });

  it("states what HAMILTON does not copy", () => {
    expect(LINEAGE_CAVEAT).toContain("HAMILTON has neither");
  });

  it("names a HAMILTON function that exists for every row", () => {
    const engine = readFileSync(join(__dirname, "..", "..", "..", "..", "packages", "hamilton", "src", "hamilton.ts"), "utf8");
    for (const name of ["saveProgress", "urgent", "shed", "whereWasI", "startStep"]) {
      expect(engine, name).toMatch(new RegExp(`\\b${name}\\(`));
    }
  });
});
