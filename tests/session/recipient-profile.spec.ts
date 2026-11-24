import { test, expect } from "@playwright/test";
const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: origin }]);
  await request.get(`${fixture}/__edit-reset`);
  await request.get(`${fixture}/__home-mode/data`);
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await request.get(`${fixture}/__home-mode/data`);
});

test("profile loads saved values, validates, saves only changes and persists after reload", async ({ page, request }) => {
  await page.goto("/recipient");
  await page.getByRole("navigation", { name: "Recipient navigation" }).getByRole("link", { name: "Profile", exact: true }).click();
  await expect(page).toHaveURL(/\/recipient\/profile$/);
  await expect(page.getByRole("heading", { level: 1, name: "Profile" })).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Fixture");
  await expect(page.getByLabel("Phone number")).toHaveValue("01700000000");
  await expect(page.getByLabel("Address")).toHaveValue("Dhaka");
  await expect(page.getByText("fixture@example.com")).toBeVisible();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("No changes to save.")).toBeVisible();
  await page.getByLabel("Full name").fill("A");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Name must be at least 2 characters.")).toBeVisible();
  await page.getByLabel("Full name").fill("  Updated Recipient ");
  await page.getByLabel("Phone number").fill("01800000000");
  const patches: string[] = [];
  page.on("request", req => { if (req.method() === "PATCH") patches.push(req.url()); });
  const response = page.waitForResponse(res => res.request().method() === "PATCH");
  await page.getByRole("button", { name: "Save profile" }).dblclick();
  expect((await response).status()).toBe(200);
  await expect(page.getByRole("status").filter({ hasText: "Profile saved." })).toBeVisible();
  expect(patches).toHaveLength(1);
  const calls = await (await request.get(`${fixture}/__calls`)).json();
  expect(calls.filter((call: { method: string; path: string }) => call.method === "PATCH" && call.path === "/api/v1/users/me").at(-1).body).toEqual({ name: "Updated Recipient", phone: "01800000000" });
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("Updated Recipient");
  await expect(page.getByLabel("Phone number")).toHaveValue("01800000000");
  await expect(page.getByLabel("Address")).toHaveValue("Dhaka");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("rejected and uncertain saves preserve input; route and mutation are protected", async ({ page, context, request }) => {
  await page.goto("/recipient/profile");
  await page.getByLabel("Full name").fill("Rejected name");
  await page.getByLabel("Address").fill("Kept address");
  await request.get(`${fixture}/__home-mode/profile-field`);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Name is not allowed").first()).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Full name")).toHaveValue("Rejected name");
  await expect(page.getByLabel("Address")).toHaveValue("Kept address");
  await expect(page.getByRole("button", { name: "Save profile" })).toBeEnabled();
  await request.get(`${fixture}/__home-mode/profile-error`);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/We could not confirm whether/)).toBeVisible();
  await expect(page.getByLabel("Address")).toHaveValue("Kept address");
  await expect(page.getByRole("button", { name: "Save profile" })).toBeDisabled();
  await request.get(`${fixture}/__home-mode/data`);
  await page.getByRole("link", { name: "Reload saved profile" }).click();
  await expect(page.getByLabel("Full name")).toHaveValue("Fixture");
  expect((await context.request.patch("/api/users/me", { headers: { origin: "https://untrusted.test" }, data: { name: "Nope" } })).status()).toBe(403);
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: origin }]);
  await page.goto("/recipient/profile");
  await expect(page).toHaveURL(/\/admin$/);
  await context.clearCookies();
  await page.goto("/recipient/profile");
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe("/recipient/profile");
});
