import { test, expect } from "@playwright/test";

const detail = "/requests/550e8400-e29b-41d4-a716-446655440000";
test.beforeEach(async ({ request }) => {
  await request.get("http://127.0.0.1:13035/__home-mode/data");
});
test.afterEach(async ({ request }) => {
  await request.get("http://127.0.0.1:13035/__home-mode/data");
});

test("public detail links, safe fields and responsive layout", async ({ page }) => {
  await page.goto("/requests");
  await page.getByRole("article").first().getByRole("link", { name: "View request details" }).click();
  await expect(page).toHaveURL(detail);
  await expect(page.getByRole("heading", { name: "OPEN patient", exact: true })).toBeVisible();
  await expect(page.getByText("Preview hospital", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in to continue" })).toHaveAttribute("href", `/login?returnTo=${encodeURIComponent(detail)}`);
  expect(await page.content()).not.toContain("PRIVATE-");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("public detail uses verified roles and handles blocked and stale sessions", async ({ page, context }) => {
  for (const role of ["donor", "recipient", "admin"]) {
    await context.clearCookies();
    const login = await context.request.post("/api/auth/login", {
      headers: { origin: "http://localhost:3101" },
      data: { email: `demo-${role}@example.test`, password: "DemoPassword123!" },
    });
    expect(login.ok()).toBe(true);
    await page.goto(detail);
    await expect(page.getByRole("link", { name: `Open ${role} workspace` })).toHaveAttribute("href", `/${role}`);
    await expect(page.getByRole("link", { name: "Sign in to continue" })).toHaveCount(0);
  }
  await context.clearCookies();
  await context.addCookies([{ name: "accessToken", value: "fixture-blocked", url: "http://localhost:3101" }]);
  await page.goto(detail);
  await expect(page.getByText("Your account cannot access a workspace.", { exact: false })).toBeVisible();
  await context.clearCookies();
  await context.addCookies([{ name: "refreshToken", value: "fixture-refresh", url: "http://localhost:3101" }]);
  await page.goto(detail);
  await expect(page.getByRole("link", { name: "Restore your session" })).toBeVisible();
});

test("public detail handles closed, unknown and malformed requests and retries API failures", async ({ page, request }) => {
  for (const suffix of ["2", "3"]) {
    await page.goto(detail.slice(0, -1) + suffix);
    await expect(page.getByRole("heading", { name: "This request is closed" })).toBeVisible();
    await expect(page.getByRole("button", { name: /accept/i })).toHaveCount(0);
  }
  for (const path of ["/requests/not-a-uuid", detail.slice(0, -1) + "9"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Request not found" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse blood requests" })).toBeVisible();
  }
  await request.get("http://127.0.0.1:13035/__home-mode/error");
  await page.goto(detail);
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await request.get("http://127.0.0.1:13035/__home-mode/data");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "OPEN patient", exact: true })).toBeVisible();
  await expect(page).toHaveURL(detail);
});
