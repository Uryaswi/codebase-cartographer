import { describe, expect, it } from "vitest";

import { rankHotspots } from "@/lib/analysis/hotspots";

import { makeCommit } from "./helpers";

const commits = [
  makeCommit("a", ["big.py", 1, 0], ["small.py", 1, 1]),
  makeCommit("a", ["big.py", 2, 1], "small.py"),
  makeCommit("a", "small.py", ["gone.py", 5, 0]),
  makeCommit("a", ["docs/notes.md", 2, 0]),
];
const sizes = { "big.py": 4, "small.py": 1, "docs/notes.md": 2 };

describe("W2 AC1: hotspot revisions, churn, size, score", () => {
  it("reports revisions, churn, current size and score = revisions × size", () => {
    expect(rankHotspots(commits, sizes)).toEqual([
      { path: "big.py", revisions: 2, churn: 4, size: 4, score: 8 },
      { path: "small.py", revisions: 3, churn: 4, size: 1, score: 3 },
      { path: "docs/notes.md", revisions: 1, churn: 2, size: 2, score: 2 },
    ]);
  });

  it("skips files that no longer exist (no size)", () => {
    expect(rankHotspots(commits, sizes).map((r) => r.path)).not.toContain("gone.py");
  });

  it("counts a file listed twice in one commit as one revision", () => {
    const twice = [makeCommit("a", "x.py", "x.py")];
    expect(rankHotspots(twice, { "x.py": 3 })[0]).toMatchObject({ revisions: 1, churn: 2 });
  });

  it("returns nothing for an empty history", () => {
    expect(rankHotspots([], {})).toEqual([]);
  });
});

describe("W2 AC2: hotspot ordering and top truncation", () => {
  it("breaks score ties by path ascending", () => {
    const tied = [makeCommit("a", "b.py", "a.py", "c.py")];
    const ranked = rankHotspots(tied, { "a.py": 2, "b.py": 2, "c.py": 1 });
    expect(ranked.map((r) => r.path)).toEqual(["a.py", "b.py", "c.py"]);
  });

  it("keeps only the top N (default 10)", () => {
    const many = [makeCommit("a", ...Array.from({ length: 12 }, (_, i) => `f${i}.py`))];
    const allSizes = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`f${i}.py`, i + 1]));
    expect(rankHotspots(many, allSizes)).toHaveLength(10);
    expect(rankHotspots(many, allSizes, { top: 2 }).map((r) => r.path)).toEqual([
      "f11.py",
      "f10.py",
    ]);
  });
});

describe("W2 AC3: hotspot exclude globs", () => {
  it("removes files matching any glob", () => {
    const ranked = rankHotspots(commits, sizes, { exclude: ["docs/*", "*.lock"] });
    expect(ranked.map((r) => r.path)).toEqual(["big.py", "small.py"]);
  });

  it("matches like Python fnmatch: * crosses directories, ? is one character", () => {
    const deep = [makeCommit("a", "a/b/c.ts", "x1.py", "x12.py")];
    const s = { "a/b/c.ts": 1, "x1.py": 1, "x12.py": 1 };
    expect(rankHotspots(deep, s, { exclude: ["a/*", "x?.py"] }).map((r) => r.path)).toEqual([
      "x12.py",
    ]);
  });
});

describe("W2 edge case: paths named like Object.prototype members", () => {
  it("treats a file called toString with no size as missing", () => {
    expect(rankHotspots([makeCommit("a", "toString")], {})).toEqual([]);
  });
});
