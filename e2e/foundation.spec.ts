import { test, expect, type Page } from "@playwright/test";

async function person(page: Page, name: string) {
  await page.locator("#fullName").fill(name);
  await page.locator("#email").fill("e2e-creative@example.com");
  await page.locator("#phone").fill("5551234567");
  await page.locator("#location").fill("Sacramento, CA");
  await page.locator("#portfolioLink").fill("https://example.com/work");
  await page.waitForTimeout(3500); // spam check rejects instant submissions
}

test.describe("ÉLEVÉ foundation", () => {
  test("old Sessions addresses move permanently and keep their query", async ({ request }) => {
    for (const [from, to] of [
      ["/sessions", "/originals/sessions"],
      ["/sessions/back-when?ref=ig", "/originals/back-when?ref=ig"],
      ["/sessions/cast/cayla", "/talent/cayla"],
    ]) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(308);
      expect(res.headers().location, from).toBe(to);
    }
    for (const stays of ["/sessions/apply", "/sessions/experience"]) {
      const res = await request.get(stays, { maxRedirects: 0 });
      expect(res.headers().location ?? "", stays).not.toContain("/originals/apply");
      expect(res.status(), stays).not.toBe(308);
    }
  });

  test("every public section loads", async ({ page }) => {
    for (const path of ["/", "/portfolio", "/originals", "/originals/sessions", "/casting", "/talent", "/talent/apply", "/muse", "/muse/apply", "/services", "/pricing", "/about", "/contact", "/book", "/alumni", "/privacy"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.locator("h1"), path).toHaveCount(1);
    }
    expect((await page.goto("/originals/does-not-exist"))?.status()).toBe(404);
  });

  test("submenus work from the keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    const toggle = nav.getByRole("button", { name: "Services menu" });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(nav.getByRole("link", { name: "Pricing" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(nav.getByRole("link", { name: "Pricing" })).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await expect(nav.getByRole("link", { name: "Pricing" })).toBeVisible();
  });

  test("talent application explains problems, then sends", async ({ page }) => {
    await page.goto("/talent/apply");
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page.getByText("Name is required")).toBeVisible();
    await expect(page.locator("#fullName")).toBeFocused();
    await person(page, "E2E Talent");
    await page.locator("#travel").selectOption("Local only");
    await page.locator("#primaryRole").selectOption("Dancer");
    await page.locator("#experienceLevel").selectOption("Experienced");
    await page.locator("#availability").getByLabel("Weekends").check();
    await page.locator("#compensation").selectOption("Depends on the project");
    for (const box of ["adultConfirmed", "contactConsent", "noGuarantee"]) await page.locator(`#${box}`).check();
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page.getByRole("heading", { name: "You applied to the talent network." })).toBeVisible({ timeout: 15_000 });
  });

  test("Muse application sends", async ({ page }) => {
    await page.goto("/muse/apply");
    await person(page, "E2E Muse");
    await page.locator("#path").selectOption("Artist");
    await page.locator("#discipline").fill("Painter");
    await page.locator("#objective").fill("A year of portraits in one studio.");
    await page.locator("#availability").getByLabel("Flexible").check();
    for (const box of ["adultConfirmed", "noGuarantee"]) await page.locator(`#${box}`).check();
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page.getByRole("heading", { name: "Your Muse application is in." })).toBeVisible({ timeout: 15_000 });
  });

  test("casting refuses a call that is not open", async ({ request }) => {
    const res = await request.post("/api/submit/casting", {
      data: {
        fullName: "E2E Casting", email: "e2e-creative@example.com", phone: "5551234567", location: "Sacramento", portfolioLink: "https://example.com",
        adultConfirmed: true, noGuarantee: true, productionSlug: "not-a-production", roleId: "x", availabilityNote: "Any time", whyRole: "Testing a closed call",
        _ts: Date.now() - 10_000, _hp: "",
      },
    });
    expect(res.status()).toBe(400);
  });
});
