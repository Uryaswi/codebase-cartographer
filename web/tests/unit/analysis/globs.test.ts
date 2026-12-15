/** fnmatch-compatible globs (added after Stryker showed character classes were untested). */
import { describe, expect, it } from "vitest";

import { byPath, globToRegExp, isExcluded } from "@/lib/analysis/globs";

describe("globToRegExp (Python fnmatch semantics)", () => {
  it.each([
    ["*.lock", "package-lock.lock", true],
    ["*.lock", "a.locks", false],
    ["docs/*", "docs/a/b.md", true], // * crosses "/" like fnmatch
    ["a?.py", "ab.py", true],
    ["a?.py", "a.py", false],
    ["[ab].py", "a.py", true],
    ["[ab].py", "c.py", false],
    ["[!ab].py", "c.py", true],
    ["[!ab].py", "a.py", false],
    ["[a-c]x", "bx", true],
    ["x[", "x[", true], // unclosed "[" is a literal
    ["[]]", "]", true], // "]" right after "[" is a member
    ["[!]]", "a", true],
    ["[!]]", "]", false],
    ["[^a]", "^", true], // "^" is literal in fnmatch classes
    ["[^a]", "b", false],
    ["[ab", "[ab", true],
    ["a.b", "axb", false], // "." is literal
    ["(x)+", "(x)+", true], // regex metacharacters are literal
    ["$a^", "$a^", true],
    ["a\\b", "a\\b", true],
    ["*", "line1\nline2", true], // matches across newlines
  ])("%s ~ %j → %s", (pattern, path, expected) => {
    expect(globToRegExp(pattern).test(path)).toBe(expected);
  });

  it("caches compiled patterns", () => {
    expect(globToRegExp("*.md")).toBe(globToRegExp("*.md"));
  });
});

describe("isExcluded / byPath", () => {
  it("is true when any pattern matches", () => {
    expect(isExcluded("docs/a.md", ["*.lock", "docs/*"])).toBe(true);
    expect(isExcluded("src/a.ts", ["*.lock", "docs/*"])).toBe(false);
    expect(isExcluded("src/a.ts", [])).toBe(false);
  });

  it("orders by code point like Python", () => {
    expect(["b", "B", "a"].sort(byPath)).toEqual(["B", "a", "b"]);
    expect(byPath("a", "a")).toBe(0);
  });
});
