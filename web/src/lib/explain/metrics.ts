/**
 * W8 (#63, #90): the ONLY data the explain agent sees by default. Derived metrics and
 * paths; author names are replaced by stable aliases; no source code. PURE.
 */
import { analyzeCoupling, type CouplingResult } from "../analysis/coupling";
import { rankHotspots, type HotspotResult } from "../analysis/hotspots";
import { analyzeKnowledge, type KnowledgeResult } from "../analysis/knowledge";
import type { Commit } from "../analysis/types";

export type Metrics = {
  hotspots: HotspotResult[];
  coupling: CouplingResult[];
  silos: KnowledgeResult[];
  summary: { commits: number; files: number; authors: number; firstDate: string; lastDate: string };
};

export type MetricsOptions = { top?: number; exclude?: readonly string[] };

export function buildMetrics(
  commits: Commit[],
  sizes: Record<string, number>,
  options: MetricsOptions = {},
): Metrics {
  const top = options.top ?? 5;
  const exclude = options.exclude ?? [];
  const alias = authorAliases(commits);
  const silos = analyzeKnowledge(commits, { exclude })
    .slice(0, top)
    .map((k) => ({ ...k, topAuthor: alias.get(k.topAuthor) ?? "author-?" }));
  return {
    hotspots: rankHotspots(commits, sizes, { top, exclude }),
    coupling: analyzeCoupling(commits, { exclude }).slice(0, top),
    silos,
    summary: summarize(commits, alias.size),
  };
}

/** `author-1` for the earliest author, and so on (same scheme as `carto export --anonymize`). */
export function authorAliases(commits: Commit[]): Map<string, string> {
  const ordered = [...commits].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const alias = new Map<string, string>();
  for (const c of ordered)
    if (!alias.has(c.author)) alias.set(c.author, `author-${alias.size + 1}`);
  return alias;
}

function summarize(commits: Commit[], authors: number): Metrics["summary"] {
  const dates = commits.map((c) => c.date).sort();
  const files = new Set(commits.flatMap((c) => c.changes.map((ch) => ch.path)));
  return {
    commits: commits.length,
    files: files.size,
    authors,
    firstDate: dates[0] ?? "",
    lastDate: dates[dates.length - 1] ?? "",
  };
}

/** Tool `get_hotspot`: the hotspot row and, if present, the knowledge row for one path. */
export function getHotspot(m: Metrics, path: string): object {
  const hotspot = m.hotspots.find((h) => h.path === path);
  const silo = m.silos.find((k) => k.path === path);
  if (!hotspot && !silo)
    return { error: `No finding for ${path}. Known: ${knownPaths(m).join(", ")}` };
  return { path, hotspot: hotspot ?? null, knowledge: silo ?? null };
}

/** Tool `get_coupling_pair`: the coupling row for two paths, in either order. */
export function getCouplingPair(m: Metrics, a: string, b: string): object {
  const [fileA, fileB] = a < b ? [a, b] : [b, a];
  const pair = m.coupling.find((c) => c.fileA === fileA && c.fileB === fileB);
  return pair ?? { error: `No coupling finding for ${fileA} and ${fileB}.` };
}

/** Tool `get_history_summary`: repository-level counts and dates. */
export function getHistorySummary(m: Metrics): object {
  return m.summary;
}

function knownPaths(m: Metrics): string[] {
  return [...new Set([...m.hotspots.map((h) => h.path), ...m.silos.map((k) => k.path)])].sort();
}
