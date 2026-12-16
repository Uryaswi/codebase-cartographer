import { describe, expect, it } from "vitest";

import { decideToolUse, EXPLAIN_TOOLS } from "@/lib/explain/guard";

// Rewritten after the PR #10 review: the agent no longer gets Read/Grep/Glob
// (the old path checks could be bypassed with ~, UNC paths, symlinks and Grep globs).
describe("W8 decideToolUse: only the three metrics tools from #90", () => {
  it("names exactly the #90 tools", () => {
    expect(EXPLAIN_TOOLS).toEqual([
      "mcp__carto__get_hotspot",
      "mcp__carto__get_coupling_pair",
      "mcp__carto__get_history_summary",
    ]);
  });

  it.each(EXPLAIN_TOOLS)("allows %s", (tool) => {
    expect(decideToolUse(tool)).toEqual({ allow: true });
  });

  it.each([
    "Read",
    "Grep",
    "Glob",
    "Bash",
    "Write",
    "Edit",
    "WebFetch",
    "WebSearch",
    "Task",
    "mcp__other__get_hotspot",
    "mcp__carto__get_hotspot_extra",
    "",
  ])("denies %j", (tool) => {
    expect(decideToolUse(tool)).toMatchObject({
      allow: false,
      reason: expect.stringContaining("only"),
    });
  });
});
