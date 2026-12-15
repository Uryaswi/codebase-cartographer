/** W2 hotspots: TS port of cartographer/analysis/hotspots.py. PURE. */
import { byPath, isExcluded } from "./globs";
import type { Commit } from "./types";

export type HotspotResult = {
  path: string;
  revisions: number;
  churn: number;
  size: number;
  score: number;
};

export type HotspotOptions = { top?: number; exclude?: readonly string[] };

export function rankHotspots(
  commits: readonly Commit[],
  sizes: Readonly<Record<string, number>>,
  { top = 10, exclude = [] }: HotspotOptions = {},
): HotspotResult[] {
  const { revisions, churn } = countChanges(commits);
  const results: HotspotResult[] = [];
  for (const [path, revs] of revisions) {
    if (!Object.hasOwn(sizes, path) || isExcluded(path, exclude)) continue;
    const size = sizes[path];
    results.push({ path, revisions: revs, churn: churn.get(path) ?? 0, size, score: revs * size });
  }
  results.sort((a, b) => b.score - a.score || byPath(a.path, b.path));
  return results.slice(0, top);
}

/** Revisions (a commit counts once per file) and churn (added + deleted) per path. */
function countChanges(commits: readonly Commit[]) {
  const revisions = new Map<string, number>();
  const churn = new Map<string, number>();
  for (const commit of commits) {
    for (const path of new Set(commit.changes.map((c) => c.path))) {
      revisions.set(path, (revisions.get(path) ?? 0) + 1);
    }
    for (const c of commit.changes) {
      churn.set(c.path, (churn.get(c.path) ?? 0) + c.added + c.deleted);
    }
  }
  return { revisions, churn };
}
