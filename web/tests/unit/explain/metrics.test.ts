import { describe, expect, it } from "vitest";

import {
  authorAliases,
  buildMetrics,
  getCouplingPair,
  getHistorySummary,
  getHotspot,
} from "@/lib/explain/metrics";

import { makeCommit } from "../analysis/helpers";

const commits = [
  { ...makeCommit("Grace Meng", "cli/a.py", "web/b.ts", "core.py"), date: "2026-12-01" },
  { ...makeCommit("Grace Meng", "cli/a.py", "web/b.ts", "core.py"), date: "2026-12-02" },
  { ...makeCommit("Grace Meng", "cli/a.py", "web/b.ts", "core.py"), date: "2026-12-03" },
  { ...makeCommit("Ada Lovelace", "cli/a.py", "README.md"), date: "2026-11-30" },
];
const sizes = { "cli/a.py": 100, "web/b.ts": 50, "core.py": 400, "README.md": 10 };

describe("W8 #63/#90 metrics-only data for the explain agent", () => {
  it("never contains real author names (privacy rule)", () => {
    const json = JSON.stringify(buildMetrics(commits, sizes));
    expect(json).not.toContain("Grace");
    expect(json).not.toContain("Ada");
    expect(json).toContain('"topAuthor":"author-2"');
  });

  it("aliases authors by first appearance in time, like carto export --anonymize", () => {
    expect([...authorAliases(commits)]).toEqual([
      ["Ada Lovelace", "author-1"],
      ["Grace Meng", "author-2"],
    ]);
  });

  it("get_hotspot returns the hotspot and knowledge rows for a path", () => {
    const m = buildMetrics(commits, sizes);
    expect(getHotspot(m, "core.py")).toMatchObject({
      hotspot: { revisions: 3, size: 400, score: 1200 },
      knowledge: { share: 100, topAuthor: "author-2" },
    });
  });

  it("get_hotspot reports unknown paths with the known ones", () => {
    expect(getHotspot(buildMetrics(commits, sizes), "nope.py")).toMatchObject({
      error: expect.stringContaining("core.py"),
    });
  });

  it("get_coupling_pair accepts either order", () => {
    const m = buildMetrics(commits, sizes);
    expect(getCouplingPair(m, "web/b.ts", "cli/a.py")).toMatchObject({
      shared: 3,
      degree: 85,
      crossModule: true,
    });
    expect(getCouplingPair(m, "x", "y")).toMatchObject({ error: expect.any(String) });
  });

  it("get_history_summary counts commits, files, authors and the date range", () => {
    expect(getHistorySummary(buildMetrics(commits, sizes))).toEqual({
      commits: 4,
      files: 4,
      authors: 2,
      firstDate: "2026-11-30",
      lastDate: "2026-12-03",
    });
  });

  it("honours top and exclude", () => {
    const m = buildMetrics(commits, sizes, { top: 1, exclude: ["core.py"] });
    expect(m.hotspots.map((h) => h.path)).toEqual(["cli/a.py"]);
    expect(JSON.stringify(m)).not.toContain("core.py");
  });

  it("handles an empty history", () => {
    expect(getHistorySummary(buildMetrics([], {}))).toEqual({
      commits: 0,
      files: 0,
      authors: 0,
      firstDate: "",
      lastDate: "",
    });
  });
});
