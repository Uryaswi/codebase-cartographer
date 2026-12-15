import { describe, expect, it } from "vitest";

import { decideToolUse } from "@/lib/explain/guard";

const root = "/repo";

describe("W8 decideToolUse: the agent is read-only and stays in the repo", () => {
  it.each([
    ["Read", { file_path: "/repo/src/a.py" }],
    ["Read", { file_path: "src/a.py" }],
    ["Grep", { pattern: "def ", path: "/repo/src" }],
    ["Grep", { pattern: "TODO" }],
    ["Glob", { pattern: "**/*.py" }],
  ])("allows %s %j", (tool, input) => {
    expect(decideToolUse(tool, input, root)).toEqual({ allow: true });
  });

  it.each(["Bash", "Write", "Edit", "WebFetch", "WebSearch", "Task", "mcp__x__y"])(
    "denies %s",
    (tool) => {
      expect(decideToolUse(tool, {}, root)).toMatchObject({ allow: false });
    },
  );

  it.each([
    ["Read", { file_path: "/etc/passwd" }],
    ["Read", { file_path: "/repo/../secrets.txt" }],
    ["Read", { file_path: "../outside.py" }],
    ["Read", { file_path: "/repository-other/a.py" }],
    ["Grep", { pattern: "x", path: "/home/user" }],
    ["Glob", { pattern: "*.py", path: "/" }],
  ])("denies paths outside the repo: %s %j", (tool, input) => {
    expect(decideToolUse(tool, input, root)).toMatchObject({ allow: false });
  });

  it.each([
    ["Read", { file_path: "/repo/.env" }],
    ["Read", { file_path: "/repo/web/.ENV.local" }],
    ["Grep", { pattern: "KEY", path: "/repo/.env.production" }],
    ["Grep", { pattern: "KEY", glob: "**/.env*" }],
    ["Glob", { pattern: "**/.env*" }],
  ])("denies .env files: %s %j", (tool, input) => {
    expect(decideToolUse(tool, input, root)).toMatchObject({ allow: false });
  });

  it("allows .env.example (no secrets by convention)", () => {
    expect(decideToolUse("Read", { file_path: "/repo/web/.env.example" }, root)).toEqual({
      allow: true,
    });
  });

  it("denies a Read without a string path", () => {
    expect(decideToolUse("Read", { file_path: 42 }, root)).toMatchObject({ allow: false });
  });
});
