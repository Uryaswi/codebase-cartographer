import { describe, expect, it } from "vitest";

import { parseSnapshot } from "@/lib/snapshot/parse";

import { text, validDoc } from "./fixtures";

function errorsOf(doc: unknown): string[] {
  const result = parseSnapshot(text(doc));
  expect(result.ok).toBe(false);
  return result.ok ? [] : result.errors.map((e) => e.field);
}

describe("W1 AC1: parse a valid carto-export/1 document", () => {
  it("returns commits, sizes and the generation date", () => {
    const result = parseSnapshot(text(validDoc()));
    expect(result).toEqual({
      ok: true,
      snapshot: {
        generatedAt: "2026-12-15",
        commits: [
          {
            hash: "bbb2222",
            date: "2026-01-02",
            author: "author-2",
            changes: [
              { path: "web/app.ts", added: 2, deleted: 1 },
              { path: "a.py", added: 5, deleted: 0 },
            ],
          },
          {
            hash: "aaa1111",
            date: "2026-01-01",
            author: "author-1",
            changes: [{ path: "a.py", added: 1, deleted: 0 }],
          },
        ],
        sizes: { "a.py": 10, "web/app.ts": 3 },
      },
    });
  });

  it("accepts an empty history", () => {
    const result = parseSnapshot(text(validDoc({ commits: [], sizes: {} })));
    expect(result.ok && result.snapshot.commits).toEqual([]);
  });
});

describe("W1 AC2: field-specific validation errors", () => {
  it("rejects text that is not JSON", () => {
    const result = parseSnapshot("{not json");
    expect(result).toEqual({
      ok: false,
      errors: [{ field: "document", message: "Not valid JSON." }],
    });
  });

  it.each([undefined, "carto-export/2", 1])("rejects schema %s", (schema) => {
    expect(errorsOf(validDoc({ schema }))).toContain("schema");
  });

  it.each([-1, 1.5, "3", null])("rejects added = %s", (added) => {
    const doc = validDoc();
    (doc.commits as { changes: { added: unknown }[] }[])[0].changes[0].added = added;
    expect(errorsOf(doc)).toContain("commits[0].changes[0].added");
  });

  it("rejects a negative deleted count", () => {
    const doc = validDoc();
    (doc.commits as { changes: { deleted: unknown }[] }[])[1].changes[0].deleted = -2;
    expect(errorsOf(doc)).toContain("commits[1].changes[0].deleted");
  });

  it.each([-1, 2.5, "10"])("rejects size %s", (size) => {
    expect(errorsOf(validDoc({ sizes: { "a.py": size } }))).toContain("sizes[a.py]");
  });

  it.each(["2026-13-01", "2026-02-30", "yesterday", 20260101])("rejects date %s", (date) => {
    const doc = validDoc();
    (doc.commits as { date: unknown }[])[0].date = date;
    expect(errorsOf(doc)).toContain("commits[0].date");
  });

  it.each([undefined, ""])("rejects a missing hash (%s)", (hash) => {
    const doc = validDoc();
    (doc.commits as { hash: unknown }[])[1].hash = hash;
    expect(errorsOf(doc)).toContain("commits[1].hash");
  });

  it("rejects a non-object document and non-array commits", () => {
    expect(errorsOf([])).toEqual(["document"]);
    expect(errorsOf(validDoc({ commits: {} }))).toContain("commits");
  });

  it("gives every error a human-readable message", () => {
    const result = parseSnapshot(text(validDoc({ schema: "nope" })));
    expect(result.ok ? [] : result.errors).toEqual([
      { field: "schema", message: 'Expected "carto-export/1".' },
    ]);
  });
});
