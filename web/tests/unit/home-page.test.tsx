import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";

describe("Home page", () => {
  it("names the product in the only h1", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Codebase Cartographer");
  });

  it("lists the three analyses", () => {
    render(<Home />);
    for (const name of ["Hotspots", "Change coupling", "Knowledge risk"]) {
      expect(screen.getByRole("heading", { level: 3, name })).toBeInTheDocument();
    }
  });

  it("shows the carto export command", () => {
    render(<Home />);
    expect(screen.getByText(/carto export --repo/)).toBeInTheDocument();
  });
});
