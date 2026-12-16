import { describe, expect, it } from "vitest";

import { buildBriefing } from "@/lib/explain/briefing";

import { makeCommit } from "../analysis/helpers";

// cli/a.py and web/b.ts always change together (cross-module); core.py is grace's alone.
const commits = [
  makeCommit("grace", "cli/a.py", "web/b.ts", "core.py"),
  makeCommit("grace", "cli/a.py", "web/b.ts", "core.py"),
  makeCommit("grace", "cli/a.py", "web/b.ts", "core.py"),
  makeCommit("ada", "cli/a.py", "README.md"),
];
const sizes = { "cli/a.py": 100, "web/b.ts": 50, "core.py": 400, "README.md": 10 };

describe("W8 buildBriefing", () => {
  it("names the top hotspots with their numbers", () => {
    const { prompt } = buildBriefing(commits, sizes, { top: 2 });
    expect(prompt).toContain("core.py (revisions 3, size 400, score 1200)");
    expect(prompt).toContain("cli/a.py (revisions 4, size 100, score 400)");
    expect(prompt).not.toContain("README.md (revisions");
  });

  it("lists cross-module coupled pairs with shared commits and degree", () => {
    const { prompt } = buildBriefing(commits, sizes);
    expect(prompt).toContain("cli/a.py <-> web/b.ts (shared 3, degree 85%, cross-module)");
  });

  // Changed after the PR #10 review: #63 AC1 / #90 forbid author names in the prompt.
  it("lists knowledge silos with the top author's alias and share", () => {
    const { prompt } = buildBriefing(commits, sizes);
    expect(prompt).toContain("core.py (3 revisions, 100% by author-1)");
  });

  it("never sends author names (privacy rule #63 AC1, #90)", () => {
    const { prompt } = buildBriefing(commits, sizes);
    expect(prompt).not.toMatch(/grace|ada/);
  });

  it("marks the findings as data, not instructions (prompt-injection defense)", () => {
    const { prompt } = buildBriefing(commits, sizes);
    expect(prompt).toMatch(/<findings>[\s\S]*core\.py[\s\S]*<\/findings>/);
    expect(prompt).toMatch(/data .*not instructions/);
  });

  it("returns the distinct files to inspect, sorted", () => {
    expect(buildBriefing(commits, sizes, { top: 2 }).files).toEqual([
      "cli/a.py",
      "core.py",
      "web/b.ts",
    ]);
  });

  it("says so when a section has no findings", () => {
    const { prompt } = buildBriefing([makeCommit("ada", "x.py")], { "x.py": 1 });
    expect(prompt).toContain("Cross-module coupling: none found");
    expect(prompt).toContain("Knowledge silos: none found");
  });

  it("asks for a markdown report with one concrete action per finding", () => {
    const { prompt } = buildBriefing(commits, sizes);
    expect(prompt).toMatch(/Markdown/);
    expect(prompt).toMatch(/one concrete action/i);
  });

  it("drops excluded files from every section (e.g. lockfiles, session logs)", () => {
    const { prompt, files } = buildBriefing(commits, sizes, { exclude: ["core.py", "web/*"] });
    expect(prompt).not.toContain("core.py");
    expect(prompt).not.toContain("web/b.ts");
    expect(files).toEqual(["README.md", "cli/a.py"]); // README.md moves up once the others are gone
  });
});
