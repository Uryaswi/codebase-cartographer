import type { Commit } from "@/lib/analysis/types";

let counter = 0;

/** A commit touching `paths`, each with +1/-0 unless given as [path, added, deleted]. */
export function makeCommit(
  author: string,
  ...paths: (string | [string, number, number])[]
): Commit {
  counter += 1;
  return {
    hash: `c${counter}`,
    date: "2026-01-01",
    author,
    changes: paths.map((p) =>
      typeof p === "string"
        ? { path: p, added: 1, deleted: 0 }
        : { path: p[0], added: p[1], deleted: p[2] },
    ),
  };
}
