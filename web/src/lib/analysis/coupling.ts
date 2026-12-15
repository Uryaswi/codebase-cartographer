/** W3 change coupling: TS port of cartographer/analysis/coupling.py. PURE. */
import { byPath, isExcluded } from "./globs";
import type { Commit } from "./types";

export type CouplingResult = {
  fileA: string;
  fileB: string;
  shared: number;
  revsA: number;
  revsB: number;
  degree: number;
  crossModule: boolean;
};

export type CouplingOptions = {
  minShared?: number;
  minDegree?: number;
  maxChangesetSize?: number;
  exclude?: readonly string[];
};

const SEP = "\u0000"; // cannot occur in a validated path

export function analyzeCoupling(
  commits: readonly Commit[],
  { minShared = 3, minDegree = 30, maxChangesetSize = 30, exclude = [] }: CouplingOptions = {},
): CouplingResult[] {
  const revs = new Map<string, number>();
  const pairs = new Map<string, number>();
  for (const commit of commits) {
    const files = [...new Set(commit.changes.map((c) => c.path))]
      .filter((p) => !isExcluded(p, exclude))
      .sort(byPath);
    if (files.length > maxChangesetSize) continue;
    for (const f of files) revs.set(f, (revs.get(f) ?? 0) + 1);
    files.forEach((a, i) => {
      for (const b of files.slice(i + 1)) pairs.set(a + SEP + b, (pairs.get(a + SEP + b) ?? 0) + 1);
    });
  }
  return [...pairs]
    .map(([key, shared]) => toResult(key, shared, revs))
    .filter((r) => r.shared >= minShared && r.degree >= minDegree)
    .sort(strongestFirst);
}

function toResult(key: string, shared: number, revs: Map<string, number>): CouplingResult {
  const [fileA, fileB] = key.split(SEP);
  const revsA = revs.get(fileA) ?? 0;
  const revsB = revs.get(fileB) ?? 0;
  const degree = Math.floor((200 * shared) / (revsA + revsB));
  return {
    fileA,
    fileB,
    shared,
    revsA,
    revsB,
    degree,
    crossModule: moduleOf(fileA) !== moduleOf(fileB),
  };
}

function moduleOf(path: string): string {
  const slash = path.indexOf("/");
  return slash === -1 ? "." : path.slice(0, slash);
}

function strongestFirst(a: CouplingResult, b: CouplingResult): number {
  return (
    b.degree - a.degree ||
    b.shared - a.shared ||
    byPath(a.fileA, b.fileA) ||
    byPath(a.fileB, b.fileB)
  );
}
