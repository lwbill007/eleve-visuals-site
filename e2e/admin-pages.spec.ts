import { expect, test } from "@playwright/test";
import { ADMIN_PAGES } from "../src/config/admin-nav";

test.describe("Every admin page opens", () => {
  for (const { label, href } of ADMIN_PAGES) {
    test(`${label} (${href})`, async ({ page }) => {
      const response = await page.goto(href, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(200);
      await expect(page.locator("main h1").first()).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText("This page didn’t load")).toHaveCount(0);
    });
  }

  test("removed pages land on Home", async ({ page }) => {
    await page.goto("/admin/ai-operations");
    await expect(page).toHaveURL(/\/admin$/);
  });
});
