/** W3 change coupling: TS port of cartographer/analysis/coupling.py. PURE. */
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

export function analyzeCoupling(
  commits: readonly Commit[],
  options: CouplingOptions = {},
): CouplingResult[] {
  void commits;
  void options;
  return [];
}
