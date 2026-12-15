/** W4 knowledge risk: TS port of cartographer/analysis/knowledge.py. PURE. */
import { byPath, isExcluded } from "./globs";
import type { Commit } from "./types";

export type KnowledgeResult = {
  path: string;
  revs: number;
  authors: number;
  topAuthor: string;
  topCommits: number;
  share: number;
};

export type KnowledgeOptions = { minRevs?: number; minShare?: number; exclude?: readonly string[] };

export function analyzeKnowledge(
  commits: readonly Commit[],
  { minRevs = 3, minShare = 80, exclude = [] }: KnowledgeOptions = {},
): KnowledgeResult[] {
  const perFile = new Map<string, Map<string, number>>();
  for (const commit of commits) {
    for (const path of new Set(commit.changes.map((c) => c.path))) {
      if (isExcluded(path, exclude)) continue;
      const authors = perFile.get(path) ?? new Map<string, number>();
      authors.set(commit.author, (authors.get(commit.author) ?? 0) + 1);
      perFile.set(path, authors);
    }
  }
  return [...perFile]
    .map(([path, authors]) => toResult(path, authors))
    .filter((r) => r.revs >= minRevs && r.share >= minShare)
    .sort((a, b) => b.share - a.share || b.revs - a.revs || byPath(a.path, b.path));
}

function toResult(path: string, authors: Map<string, number>): KnowledgeResult {
  let revs = 0;
  let topAuthor = "";
  let topCommits = 0;
  for (const [author, count] of authors) {
    revs += count;
    const better = count > topCommits || (count === topCommits && byPath(author, topAuthor) < 0);
    if (better) [topAuthor, topCommits] = [author, count];
  }
  const share = Math.floor((100 * topCommits) / revs);
  return { path, revs, authors: authors.size, topAuthor, topCommits, share };
}
