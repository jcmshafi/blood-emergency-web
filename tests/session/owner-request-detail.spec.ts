import { test, expect } from "@playwright/test";
const path = "/recipient/requests/550e8400-e29b-41d4-a716-446655440002";
test.beforeEach(async ({ context, request }) => {
  await request.get("http://127.0.0.1:13035/__home-mode/data");
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: "http://localhost:3101" }]);
});
test.afterEach(async ({ request }) => { await request.get("http://127.0.0.1:13035/__home-mode/data"); });

test("owner detail renders private fields, assignments, capacity and recovery", async ({ page, request }) => {
  await page.goto("/recipient/requests");
  await page.getByRole("link", { name: "View my request" }).first().click();
  await expect(page).toHaveURL(/\/recipient\/requests\/550e8400-e29b-41d4-a716-446655440000$/);
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Owner detail patient");
  await expect(page.getByText("PRIVATE-OWNER-CONTACT", { exact: true })).toBeVisible();
  await expect(page.getByText("DONOR-PROFILE-CONTACT", { exact: true })).toBeVisible();
  await expect(page.getByText("DONOR-FALLBACK-CONTACT", { exact: true })).toBeVisible();
  await expect(page.locator("dt", { hasText: /^Latitude$/ }).locator("+ dd")).toHaveText("0");
  await expect(page.locator("dt", { hasText: /^Capacity filled$/ }).locator("+ dd")).toHaveText("2 of 2 units");
  await expect(page.locator("dt", { hasText: /^Completed donations$/ }).locator("+ dd")).toHaveText("1");
  await expect(page.getByText("Assigned", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  expect(await page.content()).not.toMatch(/never-expose|NEVER-RENDER-EMAIL/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await request.get("http://127.0.0.1:13035/__home-mode/error"); await page.reload();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.getByText("PRIVATE-OWNER-CONTACT", { exact: true })).toHaveCount(0);
  await request.get("http://127.0.0.1:13035/__home-mode/empty");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(page.getByText("No donor assignments yet", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "View public details" }).click();
  await expect(page).toHaveURL(/\/requests\/550e8400-e29b-41d4-a716-446655440002$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("FULFILLED patient");
  // A client navigation retains the initial document's RSC scripts. Inspect a
  // fresh public response to verify what that endpoint actually discloses.
  await page.reload();
  expect(await page.content()).not.toContain("PRIVATE-OWNER-CONTACT");
});

test("owner detail denies unrelated recipients, invalid IDs, blocked roles and missing sessions", async ({ page, context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "recipient-second", url: "http://localhost:3101" }]);
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
  expect(await page.content()).not.toMatch(/PRIVATE-OWNER-CONTACT|Assigned donor|Private request note/);
  await page.goto("/recipient/requests/not-a-uuid");
  await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: "http://localhost:3101" }]);
  await request.get("http://127.0.0.1:13035/__home-mode/recipient-forbidden"); await page.goto(path);
  await expect(page.getByRole("heading", { name: "Account access unavailable" })).toBeVisible();
  await request.get("http://127.0.0.1:13035/__home-mode/data");
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: "http://localhost:3101" }]);
  await page.goto(path); await expect(page).toHaveURL(/\/admin$/);
  await context.clearCookies(); await page.goto(path);
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe(path);
});
