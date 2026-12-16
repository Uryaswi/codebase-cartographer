/** Differential test: the TS glob port agrees with Python's fnmatch on 4,000 random cases. */
import { describe, expect, it } from "vitest";

import { globToRegExp } from "@/lib/analysis/globs";

import cases from "../../fixtures/fnmatch-oracle.json";

describe("globToRegExp vs Python fnmatch (scripts/gen-fnmatch-oracle.py)", () => {
  it("agrees on every generated case", () => {
    const mismatches = (cases as [string, string, boolean][]).filter(
      ([pattern, path, expected]) => globToRegExp(pattern).test(path) !== expected,
    );
    expect(mismatches.slice(0, 10)).toEqual([]);
  });
});
