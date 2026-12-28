import { test, expect, type Page } from "@playwright/test";

const save = (page: Page, body: object) => page.request.post("/api/admin/casting", { data: body });

test("shortlist, invite, answer, confirm and credit a person", async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000);
  const stamp = Date.now();
  const title = `E2E Casting ${stamp}`;
  const name = `E2E Dancer ${stamp}`;
  const outsider = `E2E Applicant ${stamp}`;
  const slug = title.toLowerCase().replace(/ /g, "-");
  const id = `e2e-${stamp}`;

  const before = ((await (await page.request.get("/api/admin/content?key=originals")).json()) as { value: object[] }).value;
  const production = { id, slug, title, category: "Short film", status: "Casting", published: true, casting: { open: true, deadline: "", notes: "", roles: [{ id: "lead", title: "Lead", description: "", compensation: "$200" }, { id: "second", title: "Second", description: "", compensation: "" }] } };
  expect((await page.request.put("/api/admin/content", { data: { key: "originals", value: [production, ...before] } })).ok()).toBe(true);

  const anonymous = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const person = { phone: "5551234567", location: "Sacramento, CA", instagram: "@e2e", adultConfirmed: true, noGuarantee: true, _ts: Date.now() - 10_000 };
  const talent = await anonymous.request.post("/api/submit/talent", { data: { ...person, fullName: name, email: `dancer-${stamp}@example.com`, primaryRole: "Dancer", secondaryRoles: [], experienceLevel: "Experienced", travel: "Local only", availability: ["Weekends"], compensation: "Paid work only", interests: [], contactConsent: true } });
  expect(talent.ok(), await talent.text()).toBe(true);
  const casting = await anonymous.request.post("/api/submit/casting", { data: { ...person, fullName: outsider, email: `outsider-${stamp}@example.com`, productionSlug: slug, roleId: "lead", availabilityNote: "Weekends", whyRole: "This part was written for me." } });
  expect(casting.ok(), await casting.text()).toBe(true);
  const applicant = ((await casting.json()) as { inquiryId: string }).inquiryId;
  expect((await anonymous.request.post("/api/admin/casting", { data: { action: "seen", key: { submissionId: "x", productionId: id, roleId: "lead" } } })).status()).toBe(401);

  // A casting applicant shows on their board, and cannot be used for another role.
  await page.goto(`/admin/casting/${id}`);
  await expect(page.getByRole("region", { name: "Applied" }).getByText(outsider)).toBeVisible();
  expect((await save(page, { action: "shortlist", key: { submissionId: applicant, productionId: id, roleId: "second" } })).status()).toBe(409);

  // Find and shortlist from the network, once only.
  await page.goto(`/admin/casting/people?for=${encodeURIComponent(`${id}:lead`)}`);
  await page.getByRole("searchbox").fill(name);
  await page.getByRole("button", { name: "Shortlist" }).click();
  await expect(page.getByText(`${name} shortlisted.`)).toBeVisible();
  await page.getByLabel("Any role").selectOption("Editor");
  await expect(page.getByText("Nobody matches")).toBeVisible();

  await page.goto(`/admin/casting/${id}`);
  const card = page.getByRole("listitem").filter({ hasText: name });
  await card.getByRole("button", { name: "Invite" }).click();
  await page.getByLabel("Your message (optional)").fill("We loved <b>your</b> reel.");
  await page.getByRole("button", { name: "Just make the link" }).click();
  const url = await page.getByLabel("Private link").inputValue();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("region", { name: "Invited" }).getByText(name)).toBeVisible();

  // Opening the link changes nothing; answering does, once.
  const visitor = await anonymous.newPage();
  const tracked: string[] = [];
  visitor.on("request", (r) => { if (/analytics|plausible|google/.test(r.url())) tracked.push(r.url()); });
  await visitor.goto(url);
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(`Lead in ${title}`);
  await expect(visitor.getByText("We loved <b>your</b> reel.")).toBeVisible();
  await expect(visitor.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await visitor.getByLabel(/Anything we should know/).fill("Free after the 5th");
  await visitor.getByRole("button", { name: /Yes, I.m interested/ }).click();
  await expect(visitor.getByRole("heading", { name: "You said yes." })).toBeVisible();
  expect(tracked).toEqual([]);
  expect((await anonymous.request.post("/api/casting/invitation", { data: { token: url.split("/invitation/")[1], response: "no" } })).status()).toBe(409);
  await visitor.goto(`${url}x`);
  await expect(visitor.getByRole("heading", { name: "This invitation has closed." })).toBeVisible();

  await page.reload();
  await expect(card.getByText("Free after the 5th")).toBeVisible();
  await card.getByRole("button", { name: "Mark read" }).click();
  await expect(card.getByRole("button", { name: "Mark read" })).toHaveCount(0);
  await card.getByLabel(/^Stage for /).selectOption("completed");
  await expect(page.getByRole("region", { name: "Completed" }).getByText(name)).toBeVisible();

  // An editor page opened before the credit must not wipe it.
  const stale = ((await (await page.request.get("/api/admin/content?key=originals")).json()) as { value: object[] }).value;
  await card.getByRole("button", { name: "Publish credit" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish credit" }).click();
  await expect(page.getByRole("region", { name: "Credited" }).getByText(name)).toBeVisible();
  expect((await page.request.put("/api/admin/content", { data: { key: "originals", value: stale, base: stale } })).status()).toBe(409);
  await visitor.goto(`/originals/${slug}`);
  await expect(visitor.getByText(name)).toBeVisible();

  // The person page carries the same record.
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await page.getByLabel("Private notes", { exact: true }).fill("Great on camera");
  await page.getByRole("button", { name: "Save notes" }).click();
  await expect(page.getByText("Notes saved.")).toBeVisible();

  // Cancelling, and moving the applicant on from the inbox.
  const key = { submissionId: applicant, productionId: id, roleId: "lead" };
  const made = (await (await save(page, { action: "invite", key, email: false, message: "", replyBy: "2099-01-01" })).json()) as { url: string };
  expect((await save(page, { action: "cancel", key })).ok()).toBe(true);
  await visitor.goto(made.url);
  await expect(visitor.getByRole("heading", { name: "This invitation has closed." })).toBeVisible();
  expect((await page.request.patch("/api/admin/submissions", { data: { id: applicant, status: "declined" } })).ok()).toBe(true);
  await page.goto(`/admin/casting/${id}`);
  await expect(page.getByText("Not moving forward or withdrawn (1)")).toBeVisible();

  const after = ((await (await page.request.get("/api/admin/content?key=originals")).json()) as { value: { id: string }[] }).value;
  await page.request.put("/api/admin/content", { data: { key: "originals", value: after.filter((p) => p.id !== id) } });
  await anonymous.close();
});
