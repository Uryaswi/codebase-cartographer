import { describe, expect, it } from "vitest";

import { analyzeKnowledge } from "@/lib/analysis/knowledge";

import { makeCommit } from "./helpers";

const open = { minRevs: 1, minShare: 0 };
const byPath = (commits: Parameters<typeof analyzeKnowledge>[0]) =>
  Object.fromEntries(analyzeKnowledge(commits, open).map((r) => [r.path, r]));

describe("W4 AC1: author statistics", () => {
  it("reports revs, authors, top author, top commits and share", () => {
    const commits = [
      makeCommit("Ada", "a.py"),
      makeCommit("Ada", "a.py", "b.py"),
      makeCommit("Ada", "a.py"),
      makeCommit("Bob", "a.py", "b.py"),
    ];
    expect(byPath(commits)["a.py"]).toEqual({
      path: "a.py",
      revs: 4,
      authors: 2,
      topAuthor: "Ada",
      topCommits: 3,
      share: 75,
    });
  });

  it("rounds share down and counts a file listed twice in a commit once", () => {
    const commits = [
      makeCommit("Ada", "c.py", "c.py"),
      makeCommit("Ada", "c.py"),
      makeCommit("Bob", "c.py"),
    ];
    expect(byPath(commits)["c.py"]).toMatchObject({ revs: 3, topCommits: 2, share: 66 });
  });
});

describe("W4 AC2: top-author tie-break", () => {
  it("picks the alphabetically smallest of tied authors", () => {
    const commits = [
      makeCommit("Zoe", "t.py"),
      makeCommit("Ann", "t.py"),
      makeCommit("Max", "t.py"),
    ];
    expect(byPath(commits)["t.py"]).toMatchObject({ topAuthor: "Ann", topCommits: 1, share: 33 });
  });
});

describe("W4 AC3: thresholds and ordering", () => {
  it("keeps revs >= minRevs (default 3) and share >= minShare (default 80)", () => {
    const solo = Array.from({ length: 3 }, () => makeCommit("Ada", "solo.py"));
    const shared = [
      ...Array.from({ length: 3 }, () => makeCommit("Ada", "mixed.py")),
      makeCommit("Bob", "mixed.py"),
    ];
    const young = [makeCommit("Ada", "new.py"), makeCommit("Ada", "new.py")];
    expect(analyzeKnowledge([...solo, ...shared, ...young]).map((r) => r.path)).toEqual([
      "solo.py",
    ]);
  });

  it("sorts by share desc, revs desc, path asc", () => {
    const many = (author: string, path: string, n: number) =>
      Array.from({ length: n }, () => makeCommit(author, path));
    const commits = [
      ...many("A", "b.py", 3),
      ...many("A", "a.py", 3),
      ...many("A", "c.py", 5),
      ...many("A", "d.py", 4),
      makeCommit("B", "d.py"),
    ];
    expect(analyzeKnowledge(commits).map((r) => r.path)).toEqual(["c.py", "a.py", "b.py", "d.py"]);
  });
});

describe("W4 AC4: exclusions", () => {
  it("ignores files matching any exclude glob", () => {
    const commits = [makeCommit("Ada", "a.lock", "src/a.py")];
    expect(analyzeKnowledge(commits, { ...open, exclude: ["*.lock"] }).map((r) => r.path)).toEqual([
      "src/a.py",
    ]);
  });
});
