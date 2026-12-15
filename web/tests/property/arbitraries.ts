import fc from "fast-check";

import type { Commit } from "@/lib/analysis/types";

/** Small path/author alphabets so generated commits actually share files and authors. */
export const pathArb = fc.constantFrom(
  "a.py",
  "b.py",
  "src/x.ts",
  "src/y.ts",
  "web/z.tsx",
  "README.md",
);
export const authorArb = fc.constantFrom("ada", "alan", "grace", "linus");

export const commitArb: fc.Arbitrary<Commit> = fc.record({
  hash: fc.stringMatching(/^[0-9a-f]{7}$/),
  date: fc.constant("2026-12-01"),
  author: authorArb,
  changes: fc.array(fc.record({ path: pathArb, added: fc.nat(500), deleted: fc.nat(500) }), {
    minLength: 1,
    maxLength: 6,
  }),
});

export const commitsArb = fc.array(commitArb, { maxLength: 40 });
