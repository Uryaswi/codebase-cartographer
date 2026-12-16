/** Property-based tests (fast-check) for the untrusted-input boundary (W1). */
import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { isSafePath, parseSnapshot, SCHEMA } from "@/lib/snapshot/parse";

import { commitsArb } from "./arbitraries";

describe("parseSnapshot properties", () => {
  it("never throws, whatever the input text", () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string(),
          fc.json(),
          fc.jsonValue().map((v) => JSON.stringify(v)),
        ),
        (text) => {
          expect(() => parseSnapshot(text)).not.toThrow();
        },
      ),
    );
  });

  it("round-trips any well-formed export (unique hashes) unchanged", () => {
    fc.assert(
      fc.property(commitsArb, (raw) => {
        const commits = raw.filter((c, i) => raw.findIndex((d) => d.hash === c.hash) === i);
        const text = JSON.stringify({
          schema: SCHEMA,
          generated_at: "2026-12-15",
          commits,
          sizes: { "a.py": 3 },
        });
        const result = parseSnapshot(text);
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.snapshot.commits).toEqual(commits);
      }),
    );
  });

  it("rejects any path containing a '..' segment", () => {
    fc.assert(
      fc.property(
        fc.array(fc.stringMatching(/^[a-z]{1,5}$/), { maxLength: 3 }),
        fc.nat(3),
        (parts, at) => {
          const segments = [...parts];
          segments.splice(Math.min(at, segments.length), 0, "..");
          expect(isSafePath(segments.join("/"))).toBe(false);
        },
      ),
    );
  });

  it("rejects absolute paths", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z/]{0,20}$/), (rest) => {
        expect(isSafePath(`/${rest}`)).toBe(false);
      }),
    );
  });
});
