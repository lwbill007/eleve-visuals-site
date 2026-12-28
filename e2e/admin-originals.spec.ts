import { test, expect } from "@playwright/test";

test("a production goes from admin to the site, takes a casting application, and closes", async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  const title = `E2E Production ${Date.now()}`;
  const slug = title.toLowerCase().replace(/ /g, "-");
  await page.goto("/admin/originals");
  await page.getByRole("button", { name: "Add a production" }).click();
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Published", { exact: true }).check();
  await page.getByRole("checkbox", { name: /Casting is open/ }).check();
  await page.getByRole("group", { name: "Roles", exact: true }).getByRole("button", { name: "Add" }).click();
  await page.getByLabel("Roles 1: Role").fill("Lead");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expect(page.getByText("Originals saved.")).toBeVisible();

  const visitor = await (await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } })).newPage();
  await visitor.goto(`/originals/${slug}`);
  await expect(visitor.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await visitor.getByRole("link", { name: "Lead" }).click();
  await expect(visitor.locator("#roleId")).not.toHaveValue("");
  await visitor.locator("#fullName").fill("E2E Actor");
  await visitor.locator("#email").fill("e2e-actor@example.com");
  await visitor.locator("#phone").fill("5551234567");
  await visitor.locator("#location").fill("Sacramento, CA");
  await visitor.locator("#instagram").fill("@e2eactor");
  await visitor.locator("#whyRole").fill("This part was written for me.");
  await visitor.locator("#availabilityNote").fill("Weekends");
  for (const box of ["adultConfirmed", "noGuarantee"]) await visitor.locator(`#${box}`).check();
  await visitor.waitForTimeout(3500);
  await visitor.getByRole("button", { name: "Send application" }).click();
  await expect(visitor.getByRole("heading", { name: "Your casting application is in." })).toBeVisible({ timeout: 15_000 });

  await page.goto("/admin/submissions?type=casting");
  await expect(page.getByRole("heading", { name: "Casting Applications" }).first()).toBeVisible();
  await page.getByRole("button", { name: "View", exact: true }).first().click();
  await expect(page.getByText(title).first()).toBeVisible();
  await page.getByLabel("Casting application status").first().selectOption("shortlisted");
  await expect(page.getByText("Status updated.")).toBeVisible();

  await page.goto("/admin/originals");
  await page.getByRole("button", { name: title, exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Remove production" }).click();
  await page.getByRole("button", { name: /^Save/ }).click();
  await expect(page.getByText("Originals saved.")).toBeVisible();
  expect((await visitor.goto(`/originals/${slug}`))?.status()).toBe(404);
});
