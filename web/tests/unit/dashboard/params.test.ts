import { describe, expect, it } from "vitest";

import { DEFAULTS, parseDashboardParams } from "@/lib/dashboard/params";

describe("W9 #68: threshold controls update results without re-upload", () => {
  it("uses PRD defaults when nothing is given", () => {
    expect(parseDashboardParams({})).toEqual(DEFAULTS);
  });

  it("reads the tab and every threshold", () => {
    const params = parseDashboardParams({
      tab: "coupling",
      top: "25",
      minShared: "5",
      minDegree: "50",
      maxChangeset: "12",
      minRevs: "2",
      minShare: "90",
    });
    expect(params).toMatchObject({
      tab: "coupling",
      top: 25,
      minShared: 5,
      minDegree: 50,
      maxChangeset: 12,
      minRevs: 2,
      minShare: 90,
    });
  });

  it("falls back to defaults for unknown tabs and invalid numbers", () => {
    const params = parseDashboardParams({
      tab: "admin",
      top: "-3",
      minDegree: "abc",
      minShare: "1.5",
    });
    expect(params).toMatchObject({ tab: "hotspots", top: 10, minDegree: 30, minShare: 80 });
  });

  it("clamps percentages to 0-100 and counts to 1-500", () => {
    const params = parseDashboardParams({
      minDegree: "150",
      minShare: "0",
      top: "100000",
      minShared: "0",
    });
    expect(params).toMatchObject({ minDegree: 100, minShare: 0, top: 500, minShared: 1 });
  });

  it("splits exclude globs on commas, trims and drops empties (max 20)", () => {
    expect(parseDashboardParams({ exclude: " *.lock, docs/* ,," }).exclude).toEqual([
      "*.lock",
      "docs/*",
    ]);
    const many = Array.from({ length: 30 }, (_, i) => `g${i}`).join(",");
    expect(parseDashboardParams({ exclude: many }).exclude).toHaveLength(20);
  });

  it("uses the first value when a param is repeated", () => {
    expect(parseDashboardParams({ top: ["7", "9"] }).top).toBe(7);
  });
});
