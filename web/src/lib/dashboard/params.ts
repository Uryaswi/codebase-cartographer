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

export function parseDashboardParams(params: SearchParams): DashboardParams {
  void params;
  return DEFAULTS;
}
