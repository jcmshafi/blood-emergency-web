import { test, expect, type APIRequestContext } from "@playwright/test";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const mode = (request: APIRequestContext, value: string) => request.get(`${fixture}/__home-mode/${value}`);
const queries = async (request: APIRequestContext) =>
  (await (await request.get(`${fixture}/__admin-queries`)).json()) as Record<string, string>[];

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: origin }]);
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});

test("audit logs are read-only, filterable, sortable and paginated", async ({ page, request }) => {
  await page.goto("/admin/audit-logs");
  await expect(page).toHaveTitle("Audit logs | Blood Emergency");
  await expect(page.getByRole("heading", { level: 1, name: "Audit logs" })).toBeVisible();
  await expect(page.getByText("Showing 1 to 20 of 26 entries.")).toBeVisible();
  expect((await queries(request)).at(-1)).toEqual({ path: "audit-logs", page: "1", limit: "20", sortBy: "createdAt", sortOrder: "desc" });

  // Newest first; moderation details use an allow-list so internal fields never render.
  const first = page.getByRole("row").nth(1);
  await expect(first).toContainText("USER_ACTIVATED");
  await expect(first).toContainText("Seed reason 26");
  await expect(first).toContainText("Fixture");
  await expect(page.getByRole("row").filter({ hasText: "Seed reason 25" })).toContainText("ACTIVE → BLOCKED");
  await expect(page.locator("body")).not.toContainText("never-expose");
  await expect(page.locator("body")).not.toContainText("internalNote");

  // No way to change history: no edit, delete or other mutation controls anywhere on the page.
  await expect(page.getByRole("button", { name: /edit|delete|remove|clear log|save/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /edit|delete|remove/i })).toHaveCount(0);

  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText("Showing 21 to 26 of 26 entries.")).toBeVisible();

  await page.getByLabel("Action").fill("user_blocked");
  await page.getByLabel("Resource").fill("User");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/action=user_blocked/);
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.getByText("Showing 1 to 9 of 9 matching entries.")).toBeVisible();
  expect((await queries(request)).at(-1)).toMatchObject({ action: "user_blocked", resource: "User", page: "1" });

  await page.getByLabel("Sort order").selectOption("asc");
  await page.getByLabel("Entries per page").selectOption("10");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/sortOrder=asc/);
  await expect(page.getByRole("row").nth(1)).toContainText("Seed reason 1");
  expect((await queries(request)).at(-1)).toMatchObject({ sortOrder: "asc", limit: "10" });
  await expect(page.getByRole("row").nth(1)).toContainText("Seed reason 1");

  await page.goto("/admin/audit-logs?action=NOTHING_LIKE_THIS");
  await expect(page.getByText("No matching entries")).toBeVisible();
  await page.goto("/admin/audit-logs?sortBy=userId&limit=999&page=abc&action=");
  await expect(page.getByText("Showing 1 to 20 of 26 entries.")).toBeVisible();
  expect((await queries(request)).at(-1)).toEqual({ path: "audit-logs", page: "1", limit: "20", sortBy: "createdAt", sortOrder: "desc" });
  await page.goto("/admin/audit-logs?page=99");
  await expect(page).toHaveURL(/page=2/);

  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("audit logs handle empty, failures, slow loads and other roles", async ({ page, context, request }) => {
  await mode(request, "admin-list-error");
  await page.goto("/admin/audit-logs");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await mode(request, "data");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Showing 1 to 20 of 26 entries.")).toBeVisible();

  await mode(request, "admin-list-forbidden");
  await page.goto("/admin/audit-logs");
  await expect(page.getByRole("heading", { name: "Account access unavailable" })).toBeVisible();
  await mode(request, "slow");
  await page.goto("/admin/audit-logs", { waitUntil: "commit" });
  await expect(page.getByRole("status", { name: "Loading audit logs" })).toBeVisible();
  await expect(page.getByText("Showing 1 to 20 of 26 entries.")).toBeVisible();
  await mode(request, "data");

  await context.clearCookies();
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: origin }]);
  await page.goto("/admin/audit-logs");
  await expect(page).toHaveURL(/\/recipient$/);
  await context.clearCookies();
  await page.goto("/admin/audit-logs");
  await expect(page).toHaveURL(/\/login\?/);
});
