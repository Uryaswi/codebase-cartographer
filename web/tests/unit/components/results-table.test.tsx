import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CouplingTable, HotspotsTable, KnowledgeTable } from "@/components/results-table";

describe("results tables", () => {
  it("hotspots: one row per file with column headers", () => {
    render(
      <HotspotsTable rows={[{ path: "a.py", revisions: 3, churn: 9, size: 10, score: 30 }]} />,
    );
    expect(screen.getByRole("columnheader", { name: "Score" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /a\.py 3 9 10 30/ })).toBeInTheDocument();
  });

  it("coupling: cross-module pairs are marked with text, not color alone", () => {
    render(
      <CouplingTable
        rows={[
          {
            fileA: "cli/a.py",
            fileB: "web/b.ts",
            shared: 3,
            revsA: 3,
            revsB: 3,
            degree: 100,
            crossModule: true,
          },
          {
            fileA: "web/a.ts",
            fileB: "web/b.ts",
            shared: 3,
            revsA: 4,
            revsB: 4,
            degree: 75,
            crossModule: false,
          },
        ]}
      />,
    );
    expect(screen.getByText("⚠ cross-module")).toBeInTheDocument();
    expect(screen.getByText("same module")).toBeInTheDocument();
  });

  it("knowledge: shows the top author and share", () => {
    render(
      <KnowledgeTable
        rows={[
          { path: "x.py", revs: 5, authors: 1, topAuthor: "author-1", topCommits: 5, share: 100 },
        ]}
      />,
    );
    expect(screen.getByRole("row", { name: /x\.py 5 1 author-1 100%/ })).toBeInTheDocument();
  });

  it.each([
    [<HotspotsTable key="h" rows={[]} />, "No hotspots"],
    [<CouplingTable key="c" rows={[]} />, "No coupled pairs"],
    [<KnowledgeTable key="k" rows={[]} />, "No knowledge silos"],
  ])("empty state %#", (element, text) => {
    render(element);
    expect(screen.getByText(new RegExp(text))).toBeInTheDocument();
  });
});
