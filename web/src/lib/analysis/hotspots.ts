/** W2 hotspots: TS port of cartographer/analysis/hotspots.py. PURE. */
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
  options: HotspotOptions = {},
): HotspotResult[] {
  void commits;
  void sizes;
  void options;
  return [];
}
