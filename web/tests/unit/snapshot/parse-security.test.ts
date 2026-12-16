import { describe, expect, it } from "vitest";

import { MAX_BYTES, MAX_COMMITS, parseSnapshot } from "@/lib/snapshot/parse";

import { text, validDoc } from "./fixtures";

function withPath(path: string): Record<string, unknown> {
  return validDoc({
    commits: [
      { hash: "c1", date: "2026-01-01", author: "a", changes: [{ path, added: 1, deleted: 0 }] },
    ],
    sizes: {},
  });
}

function fields(result: ReturnType<typeof parseSnapshot>): string[] {
  return result.ok ? [] : result.errors.map((e) => e.field);
}

describe("W1 AC3 (security): reject unsafe paths", () => {
  it.each([
    ["absolute POSIX", "/etc/passwd"],
    ["absolute Windows", "C:\\Windows\\system32"],
    ["parent segment", "src/../../secret"],
    ["leading parent", "../outside.py"],
    ["NUL byte", "a\u0000.py"],
    ["too long", "a/".repeat(512) + "b.py"],
  ])("rejects a %s path in commits", (_label, path) => {
    expect(fields(parseSnapshot(text(withPath(path))))).toContain("commits[0].changes[0].path");
  });

  it("rejects an unsafe path used as a sizes key", () => {
    const result = parseSnapshot(text(validDoc({ sizes: { "../x.py": 3 } })));
    expect(fields(result)).toContain("sizes[../x.py]");
  });

  it.each(["src/a..b.py", "..hidden/file", "a/b/c.py", "x".repeat(1024)])("accepts %s", (path) => {
    expect(parseSnapshot(text(withPath(path))).ok).toBe(true);
  });
});

describe("W1 AC4 (security): reject oversized documents before full parsing", () => {
  it("rejects a document over 5 MB without parsing it", () => {
    const huge = `{"pad":"${"x".repeat(MAX_BYTES)}"}`;
    expect(parseSnapshot(huge)).toEqual({
      ok: false,
      errors: [{ field: "document", message: "Document is larger than 5 MB." }],
    });
  });

  it("counts bytes, not characters", () => {
    // Fewer than 5 M characters, but more than 5 MB once UTF-8 encoded (é = 2 bytes).
    const multibyte = `{"pad":"${"é".repeat(MAX_BYTES / 2 + 1)}"}`;
    expect(fields(parseSnapshot(multibyte))).toEqual(["document"]);
  });

  it("rejects more than 50,000 commits before validating them", () => {
    const commits = Array.from({ length: MAX_COMMITS + 1 }, () => 0); // invalid entries
    const result = parseSnapshot(text(validDoc({ commits })));
    expect(result).toEqual({
      ok: false,
      errors: [{ field: "commits", message: "More than 50,000 commits." }],
    });
  });

  it("accepts exactly 50,000 commits", () => {
    const commits = Array.from({ length: MAX_COMMITS }, (_, i) => ({
      hash: `h${i}`,
      date: "2026-01-01",
      author: "a",
      changes: [],
    }));
    const result = parseSnapshot(text(validDoc({ commits, sizes: {} })));
    expect(result.ok && result.snapshot.commits.length).toBe(MAX_COMMITS);
  });
});

describe("W1 AC5: duplicate commit hashes counted once", () => {
  it("keeps the first commit with a given hash", () => {
    const doc = validDoc();
    const commits = doc.commits as Record<string, unknown>[];
    commits.push({ ...commits[1], author: "dup" });
    const result = parseSnapshot(text(doc));
    expect(result.ok && result.snapshot.commits.map((c) => [c.hash, c.author])).toEqual([
      ["bbb2222", "author-2"],
      ["aaa1111", "author-1"],
    ]);
  });
});
