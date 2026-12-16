import { describe, expect, it } from "vitest";

import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it.each([
    ["Payments Team", "payments-team"],
    ["  API / Core  ", "api-core"],
    ["Café Ünïcode", "cafe-unicode"],
    ["!!!", "untitled"],
    ["", "untitled"],
  ])("%s → %s", (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });

  it("is at most 40 characters and never ends with a dash", () => {
    const slug = slugify("a".repeat(39) + " b c");
    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug.endsWith("-")).toBe(false);
  });
});
