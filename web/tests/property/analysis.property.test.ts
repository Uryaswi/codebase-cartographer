/**
 * Property-based tests (fast-check): invariants of the PRD formulas that must
 * hold for ANY commit history, not just the hand-picked examples in tests/unit.
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { analyzeCoupling } from "@/lib/analysis/coupling";
import { globToRegExp } from "@/lib/analysis/globs";
import { rankHotspots } from "@/lib/analysis/hotspots";
import { analyzeKnowledge } from "@/lib/analysis/knowledge";

import { commitsArb, pathArb } from "./arbitraries";

const sizesArb = fc.dictionary(pathArb, fc.nat(2000));
const all = { minShared: 1, minDegree: 0, maxChangesetSize: 1000 };

describe("coupling invariants (F3)", () => {
  it("pairs are ordered, distinct, and degree = 200*shared // (revsA+revsB) ≤ 100", () => {
    fc.assert(
      fc.property(commitsArb, (commits) => {
        for (const r of analyzeCoupling(commits, all)) {
          expect(r.fileA < r.fileB).toBe(true);
          expect(r.shared).toBeLessThanOrEqual(Math.min(r.revsA, r.revsB));
          expect(r.degree).toBe(Math.floor((200 * r.shared) / (r.revsA + r.revsB)));
          expect(r.degree).toBeLessThanOrEqual(100);
        }
      }),
    );
  });

  it("raising thresholds only removes results (monotonic)", () => {
    fc.assert(
      fc.property(commitsArb, fc.nat(5), fc.nat(100), (commits, minShared, minDegree) => {
        const loose = analyzeCoupling(commits, all).map((r) => `${r.fileA}|${r.fileB}`);
        const strict = analyzeCoupling(commits, { ...all, minShared: minShared + 1, minDegree });
        for (const r of strict) expect(loose).toContain(`${r.fileA}|${r.fileB}`);
      }),
    );
  });

  it("does not depend on commit order", () => {
    fc.assert(
      fc.property(commitsArb, (commits) => {
        expect(analyzeCoupling([...commits].reverse(), all)).toEqual(analyzeCoupling(commits, all));
      }),
    );
  });

  it("results are sorted by degree desc, shared desc, fileA, fileB", () => {
    fc.assert(
      fc.property(commitsArb, (commits) => {
        const key = (r: ReturnType<typeof analyzeCoupling>[number]) => [
          -r.degree,
          -r.shared,
          r.fileA,
          r.fileB,
        ];
        const rows = analyzeCoupling(commits, all);
        const sorted = [...rows].sort((a, b) => {
          const [x, y] = [key(a), key(b)];
          for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
          return 0;
        });
        expect(rows).toEqual(sorted);
      }),
    );
  });
});

describe("hotspot invariants (F2)", () => {
  it("score = revisions × size, at most `top` rows, never a file missing from sizes", () => {
    fc.assert(
      fc.property(commitsArb, sizesArb, fc.integer({ min: 1, max: 20 }), (commits, sizes, top) => {
        const rows = rankHotspots(commits, sizes, { top });
        expect(rows.length).toBeLessThanOrEqual(top);
        for (const r of rows) {
          expect(Object.hasOwn(sizes, r.path)).toBe(true);
          expect(r.score).toBe(r.revisions * r.size);
          expect(r.revisions).toBeGreaterThanOrEqual(1);
        }
      }),
    );
  });

  it("excluding a file removes it and nothing else changes for other files", () => {
    fc.assert(
      fc.property(commitsArb, sizesArb, pathArb, (commits, sizes, excluded) => {
        const before = rankHotspots(commits, sizes, { top: 100 }).filter(
          (r) => r.path !== excluded,
        );
        const after = rankHotspots(commits, sizes, { top: 100, exclude: [excluded] });
        expect(after).toEqual(before);
      }),
    );
  });
});

describe("knowledge invariants (F4)", () => {
  it("share = 100*topCommits // revs, 1 ≤ authors ≤ revs, topCommits ≤ revs", () => {
    fc.assert(
      fc.property(commitsArb, (commits) => {
        for (const r of analyzeKnowledge(commits, { minRevs: 1, minShare: 0 })) {
          expect(r.share).toBe(Math.floor((100 * r.topCommits) / r.revs));
          expect(r.authors).toBeGreaterThanOrEqual(1);
          expect(r.authors).toBeLessThanOrEqual(r.revs);
          expect(r.topCommits).toBeLessThanOrEqual(r.revs);
          // The top author has at least an even share of the commits.
          expect(r.topCommits * r.authors).toBeGreaterThanOrEqual(r.revs);
        }
      }),
    );
  });

  it("a single-author history makes every file 100% that author", () => {
    fc.assert(
      fc.property(commitsArb, (commits) => {
        const solo = commits.map((c) => ({ ...c, author: "ada" }));
        for (const r of analyzeKnowledge(solo, { minRevs: 1, minShare: 0 })) {
          expect(r).toMatchObject({ authors: 1, topAuthor: "ada", share: 100 });
        }
      }),
    );
  });
});

const globArb = fc.string({
  unit: fc.constantFrom("[", "]", "!", "-", "^", "\\", "a", "z", "*", "?", "/", "&"),
  maxLength: 12,
});

describe("glob invariants", () => {
  it("compiles ANY pattern without throwing (exclude globs come from the URL)", () => {
    fc.assert(
      // Biased toward glob syntax: plain fc.string() almost never builds a class with a range.
      fc.property(globArb, (pattern) => {
        expect(() => globToRegExp(pattern)).not.toThrow();
      }),
      { numRuns: 1000 },
    );
  });

  it("a pattern without wildcards matches exactly itself", () => {
    fc.assert(
      fc.property(
        fc.string().filter((p) => !/[*?[]/.test(p)),
        (literal) => {
          expect(globToRegExp(literal).test(literal)).toBe(true);
          expect(globToRegExp(literal).test(`${literal}x`)).toBe(false);
        },
      ),
    );
  });
});
