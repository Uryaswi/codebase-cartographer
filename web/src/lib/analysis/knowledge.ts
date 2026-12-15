/** W4 knowledge risk: TS port of cartographer/analysis/knowledge.py. PURE. */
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
  options: KnowledgeOptions = {},
): KnowledgeResult[] {
  void commits;
  void options;
  return [];
}
