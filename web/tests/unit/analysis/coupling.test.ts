import { describe, expect, it } from "vitest";

import { analyzeCoupling } from "@/lib/analysis/coupling";

import { makeCommit } from "./helpers";

const open = { minShared: 1, minDegree: 0 };
const repeat = (n: number, ...paths: string[]) =>
  Array.from({ length: n }, () => makeCommit("a", ...paths));

describe("W3 AC1: pair counting", () => {
  it("counts each unordered pair once per commit, stored alphabetically", () => {
    const results = analyzeCoupling([makeCommit("a", "b.py", "a.py")], open);
    expect(results.map((r) => [r.fileA, r.fileB, r.shared])).toEqual([["a.py", "b.py", 1]]);
  });

  it("never pairs a file with itself, and a one-file commit makes no pairs", () => {
    expect(
      analyzeCoupling([makeCommit("a", "a.py", "a.py"), makeCommit("a", "b.py")], open),
    ).toEqual([]);
  });

  it("produces every pair of a three-file commit", () => {
    const results = analyzeCoupling([makeCommit("a", "c", "a", "b")], open);
    expect(results.map((r) => `${r.fileA}-${r.fileB}`)).toEqual(["a-b", "a-c", "b-c"]);
  });
});

describe("W3 AC2: coupling degree", () => {
  it("degree = (200 × shared) // (revsA + revsB)", () => {
    const commits = [...repeat(2, "a.py", "b.py"), makeCommit("a", "a.py")];
    expect(analyzeCoupling(commits, open)[0]).toEqual({
      fileA: "a.py",
      fileB: "b.py",
      shared: 2,
      revsA: 3,
      revsB: 2,
      degree: 80,
      crossModule: false,
    });
  });

  it("rounds down", () => {
    const third = [makeCommit("a", "a", "b"), ...repeat(4, "a")]; // 200 × 1 / (5 + 1) = 33.3
    expect(analyzeCoupling(third, open)[0].degree).toBe(33);
  });
});

describe("W3 AC3: large commits ignored", () => {
  it("drops commits touching more than maxChangesetSize files from revs and shared", () => {
    const big = makeCommit("a", "a", "b", "c");
    const results = analyzeCoupling([big, makeCommit("a", "a", "b")], {
      ...open,
      maxChangesetSize: 2,
    });
    expect(results).toEqual([
      { fileA: "a", fileB: "b", shared: 1, revsA: 1, revsB: 1, degree: 100, crossModule: false },
    ]);
  });

  it("keeps a commit of exactly maxChangesetSize files (default 30)", () => {
    const thirty = Array.from({ length: 30 }, (_, i) => `f${String(i).padStart(2, "0")}`);
    expect(analyzeCoupling([makeCommit("a", ...thirty)], open)).toHaveLength(435);
    expect(analyzeCoupling([makeCommit("a", ...thirty, "f30")], open)).toEqual([]);
  });
});

describe("W3 AC4: thresholds and ordering", () => {
  it("applies minShared (default 3) and minDegree (default 30)", () => {
    const commits = [...repeat(3, "a", "b"), ...repeat(2, "c", "d")];
    expect(analyzeCoupling(commits).map((r) => r.fileA)).toEqual(["a"]);
    const weak = [...repeat(3, "x", "y"), ...repeat(20, "x")]; // degree 200*3/26 = 23
    expect(analyzeCoupling(weak)).toEqual([]);
  });

  it("sorts by degree desc, shared desc, fileA asc, fileB asc", () => {
    const commits = [
      ...repeat(2, "m", "n"), // degree 100, shared 2
      ...repeat(3, "b", "c"), // degree 100, shared 3
      ...repeat(1, "a", "z"), // degree 100, shared 1
      makeCommit("a", "a", "y"),
      makeCommit("a", "y"),
    ];
    // b-c: degree 100, shared 3 · m-n: 100, 2 · a-z: 200/(2+1) = 66 · a-y: 200/(2+2) = 50
    const order = analyzeCoupling(commits, open).map((r) => `${r.fileA}-${r.fileB}`);
    expect(order).toEqual(["b-c", "m-n", "a-z", "a-y"]);
  });
});

describe("W3 AC5: exclusions", () => {
  it("removes excluded files before the changeset-size check", () => {
    const commit = makeCommit("a", "a.py", "b.py", "x.lock", "y.lock");
    const results = analyzeCoupling([commit], {
      ...open,
      maxChangesetSize: 2,
      exclude: ["*.lock"],
    });
    expect(results.map((r) => `${r.fileA}-${r.fileB}`)).toEqual(["a.py-b.py"]);
  });
});

describe("W3 AC6: cross-module flag", () => {
  it("flags pairs in different top-level directories; root files are module '.'", () => {
    const commits = [makeCommit("a", "web/a.ts", "web/b.ts", "cli/c.py", "setup.py")];
    const flags = Object.fromEntries(
      analyzeCoupling(commits, open).map((r) => [`${r.fileA}|${r.fileB}`, r.crossModule]),
    );
    expect(flags).toEqual({
      "cli/c.py|setup.py": true,
      "cli/c.py|web/a.ts": true,
      "cli/c.py|web/b.ts": true,
      "setup.py|web/a.ts": true,
      "setup.py|web/b.ts": true,
      "web/a.ts|web/b.ts": false,
    });
  });
});
