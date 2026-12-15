/** W9 #68: threshold controls from URL search params (pure). Invalid input → defaults. */

export type Tab = "hotspots" | "coupling" | "knowledge";
export type SearchParams = Record<string, string | string[] | undefined>;

export type DashboardParams = {
  tab: Tab;
  top: number;
  minShared: number;
  minDegree: number;
  maxChangeset: number;
  minRevs: number;
  minShare: number;
  exclude: string[];
};

export const DEFAULTS: DashboardParams = {
  tab: "hotspots",
  top: 10,
  minShared: 3,
  minDegree: 30,
  maxChangeset: 30,
  minRevs: 3,
  minShare: 80,
  exclude: [],
};

const TABS: readonly Tab[] = ["hotspots", "coupling", "knowledge"];
const MAX_COUNT = 500;
const MAX_GLOBS = 20;

export function parseDashboardParams(params: SearchParams): DashboardParams {
  const tab = first(params.tab);
  return {
    tab: TABS.includes(tab as Tab) ? (tab as Tab) : DEFAULTS.tab,
    top: count(params.top, DEFAULTS.top),
    minShared: count(params.minShared, DEFAULTS.minShared),
    minDegree: percent(params.minDegree, DEFAULTS.minDegree),
    maxChangeset: count(params.maxChangeset, DEFAULTS.maxChangeset),
    minRevs: count(params.minRevs, DEFAULTS.minRevs),
    minShare: percent(params.minShare, DEFAULTS.minShare),
    exclude: globs(params.exclude),
  };
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function integer(value: string | string[] | undefined): number | null {
  const text = first(value);
  return text !== undefined && /^-?\d+$/.test(text.trim()) ? Number(text) : null;
}

function count(value: string | string[] | undefined, fallback: number): number {
  const n = integer(value);
  if (n === null || n < 0) return fallback;
  return Math.min(Math.max(n, 1), MAX_COUNT);
}

function percent(value: string | string[] | undefined, fallback: number): number {
  const n = integer(value);
  if (n === null || n < 0) return fallback;
  return Math.min(n, 100);
}

function globs(value: string | string[] | undefined): string[] {
  const text = first(value) ?? "";
  return text
    .split(",")
    .map((g) => g.trim())
    .filter((g) => g !== "")
    .slice(0, MAX_GLOBS);
}
