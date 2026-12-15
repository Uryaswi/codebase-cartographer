import { expect, test } from "@playwright/test";

test.describe("unauthenticated visitors", () => {
  test("are redirected from /w to the sign-in page", async ({ page }) => {
    await page.goto("/w");

    await expect(page).toHaveURL("/signin?callbackUrl=%2Fw");
    await expect(page.getByRole("button", { name: "Sign in with GitHub" })).toBeVisible();
  });

  test("keep the deep link they asked for as the callback", async ({ page }) => {
    await page.goto("/w/acme/projects/api?tab=coupling");

    await expect(page).toHaveURL(
      "/signin?callbackUrl=%2Fw%2Facme%2Fprojects%2Fapi%3Ftab%3Dcoupling",
    );
  });

  test("can still see the public home page", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  });
});
