// The Apollo-source guard (.kiro/hooks/protect-apollo-source.json) must block writes into reference/apollo-11
// whatever the path field is called, and must not block files that only mention the folder.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const hook = JSON.parse(readFileSync(join(root, ".kiro/hooks/protect-apollo-source.json"), "utf8")).hooks[0];
const exitFor = (input: unknown): number => {
  try {
    execFileSync("sh", ["-c", hook.action.command], { input: JSON.stringify(input), stdio: ["pipe", "ignore", "ignore"] });
    return 0;
  } catch (e) {
    return (e as { status: number }).status;
  }
};
const SRC = "/repo/reference/apollo-11/Luminary099/EXECUTIVE.agc";

describe("protect-apollo-source hook", () => {
  it("runs before every file-writing tool", () => {
    expect(hook.trigger).toBe("PreToolUse");
    for (const t of ["fs_write", "str_replace", "fs_append", "delete_file"]) expect(new RegExp(hook.matcher).test(t)).toBe(true);
  });
  for (const key of ["path", "file", "file_path", "filePath", "target", "targetPath", "dest", "destination", "old_path", "new_path"]) {
    it(`blocks a write whose "${key}" is inside the Apollo source`, () => {
      expect(exitFor({ tool_name: "fs_write", tool_input: { [key]: SRC, text: "x" } })).toBe(2);
    });
  }
  it("blocks a relative path and a list of paths", () => {
    expect(exitFor({ tool_input: { path: "reference/apollo-11/README.md" } })).toBe(2);
    expect(exitFor({ tool_input: { paths: ["/repo/README.md", SRC] } })).toBe(2);
  });
  it("allows a file that only mentions the folder in its text", () => {
    expect(exitFor({ tool_name: "fs_write", tool_input: { path: "/repo/README.md", text: `see ${SRC}` } })).toBe(0);
    expect(exitFor({ tool_name: "str_replace", tool_input: { path: "/repo/docs/x.md", oldStr: "a", newStr: "reference/apollo-11" } })).toBe(0);
  });
});
