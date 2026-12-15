import { expect, test } from "@playwright/test";

test("home page explains the product and how to start", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Codebase Cartographer");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Codebase Cartographer");
  await expect(page.getByRole("heading", { name: "Get started" })).toBeVisible();
  await expect(page.getByText("carto export --repo path/to/repo > snapshot.json")).toBeVisible();
});
