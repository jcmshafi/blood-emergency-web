import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const dana = "a50e8400-e29b-41d4-a716-000000000001";
const mode = (request: APIRequestContext, value: string) => request.get(`${fixture}/__home-mode/${value}`);
const queries = async (request: APIRequestContext) =>
  (await (await request.get(`${fixture}/__admin-queries`)).json()) as Record<string, string>[];
const moderations = async (request: APIRequestContext) =>
  (await (await request.get(`${fixture}/__admin-moderations`)).json()) as Record<string, unknown>[];
const row = (page: Page, name: string) => page.getByRole("row").filter({ hasText: name });

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: origin }]);
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});

test("users list uses URL state, filters, sorting, pagination and safe projections", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) errors.push(message.text());
  });
  await page.goto("/admin/users");
  await expect(page).toHaveTitle("Users | Blood Emergency");
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await expect(page.getByText("Showing 1 to 10 of 26 users.")).toBeVisible();
  await expect(page.getByRole("table", { name: "User accounts" }).getByRole("row")).toHaveCount(11);
  expect((await queries(request)).at(-1)).toEqual({ path: "users", page: "1", limit: "10", sortBy: "createdAt", sortOrder: "desc" });
  await expect(page.getByRole("row").nth(1)).toContainText("Member 22");
  await expect(page.locator("body")).not.toContainText("never-expose");

  // The signed-in admin cannot moderate themselves.
  await page.goto("/admin/users?searchTerm=fixture");
  await expect(row(page, "Fixture")).toContainText("Your account");
  await expect(row(page, "Fixture").getByRole("button")).toHaveCount(0);
  await page.goto("/admin/users");

  // Filters write to the URL, reset the page and reach the API as exact values.
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText("Showing 11 to 20 of 26 users.")).toBeVisible();
  await page.getByLabel("Search").fill("  dana ");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/searchTerm=dana/);
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.getByText("Showing 1 to 1 of 1 matching users.")).toBeVisible();
  expect((await queries(request)).at(-1)).toMatchObject({ searchTerm: "dana", page: "1" });

  await page.getByRole("link", { name: "Clear filters" }).click();
  await page.getByLabel("Status").selectOption("BLOCKED");
  await page.getByLabel("Role").selectOption("DONOR");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByText("Showing 1 to 1 of 1 matching users.")).toBeVisible();
  await expect(row(page, "Bella Blocked")).toContainText("Blocked");
  expect((await queries(request)).at(-1)).toMatchObject({ role: "DONOR", status: "BLOCKED" });
  await expect(page.getByRole("button", { name: "Unblock Bella Blocked" })).toBeVisible();

  await page.goto("/admin/users?sortBy=name&sortOrder=asc&limit=20");
  await expect(page.getByRole("row").nth(1)).toContainText("Bella Blocked");
  expect((await queries(request)).at(-1)).toMatchObject({ sortBy: "name", sortOrder: "asc", limit: "20" });

  // Invalid parameters fall back instead of failing; an out-of-range page redirects; empty results explain.
  await page.goto("/admin/users?sortBy=password&role=OWNER&limit=999&page=abc&searchTerm=");
  await expect(page.getByText("Showing 1 to 10 of 26 users.")).toBeVisible();
  expect((await queries(request)).at(-1)).toEqual({ path: "users", page: "1", limit: "10", sortBy: "createdAt", sortOrder: "desc" });
  await page.goto("/admin/users?page=99");
  await expect(page).toHaveURL(/page=3/);
  await page.goto("/admin/users?searchTerm=nobody-here");
  await expect(page.getByText("No matching users")).toBeVisible();
  await expect(page.getByRole("link", { name: "Clear filters" }).first()).toBeVisible();
  expect(errors).toEqual([]);

  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("moderation is confirmed, validated, audited and keeps the list filters", async ({ page, request }) => {
  await page.goto("/admin/users?status=ACTIVE&searchTerm=dana");
  const dialog = page.getByRole("alertdialog");
  await page.getByRole("button", { name: "Block Dana Donor" }).click();
  await expect(dialog.getByText("Block user: Dana Donor?")).toBeVisible();

  // Optional reason is validated before any request.
  await dialog.getByLabel(/Reason/).fill("x".repeat(501));
  await dialog.getByRole("button", { name: "Confirm block" }).click();
  await expect(dialog.getByText("Reason cannot exceed 500 characters")).toBeVisible();
  expect(await moderations(request)).toEqual([]);

  // Rejected, field-mapped and unconfirmed failures leave the account unchanged and explain why.
  await mode(request, "admin-moderate-denied");
  await dialog.getByLabel(/Reason/).fill("Policy breach");
  await dialog.getByRole("button", { name: "Confirm block" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Access denied");
  await expect(dialog.getByRole("button", { name: "Confirm block" })).toBeVisible();
  await mode(request, "admin-moderate-field");
  await dialog.getByRole("button", { name: "Confirm block" }).click();
  await expect(dialog.getByText("Reason is not allowed here").first()).toBeVisible();
  await expect(dialog.getByLabel(/Reason/)).toHaveValue("Policy breach");
  await mode(request, "admin-moderate-error");
  await dialog.getByLabel(/Reason/).fill("Policy breach");
  await dialog.getByRole("button", { name: "Confirm block" }).click();
  await expect(dialog.getByRole("alert")).toContainText("could not confirm the result");
  await expect(dialog.getByRole("button", { name: "Refresh list" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Confirm block" })).toHaveCount(0);
  await page.reload();
  await expect(row(page, "Dana Donor")).toContainText("Active");

  // Success: pending state, one request, trimmed reason, list re-read with the same filters.
  await mode(request, "data");
  await request.get(`${fixture}/__edit-reset`);
  await page.getByRole("button", { name: "Block Dana Donor" }).click();
  await dialog.getByLabel(/Reason/).fill("  Repeated no-shows  ");
  await dialog.getByRole("button", { name: "Confirm block" }).dblclick();
  await expect(dialog.getByText("Updating user...")).toBeVisible();
  await expect(page.getByText("No matching users")).toBeVisible();
  expect(await moderations(request)).toEqual([{ id: dana, status: "BLOCKED", reason: "Repeated no-shows" }]);
  await expect(page).toHaveURL(/status=ACTIVE/);

  // The change is visible on the blocked list and in the audit log, without internal fields.
  await page.goto("/admin/users?status=BLOCKED&searchTerm=dana");
  await expect(row(page, "Dana Donor")).toContainText("Blocked");
  await page.getByRole("button", { name: "Unblock Dana Donor" }).click();
  await expect(dialog.getByText("Unblock user: Dana Donor?")).toBeVisible();
  await dialog.getByRole("button", { name: "Confirm unblock" }).click();
  await expect(page.getByText("No matching users")).toBeVisible();
  expect((await moderations(request)).at(-1)).toEqual({ id: dana, status: "ACTIVE" });

  await page.goto("/admin/audit-logs");
  const first = page.getByRole("row").nth(1);
  await expect(first).toContainText("USER_ACTIVATED");
  await expect(first).toContainText("BLOCKED → ACTIVE");
  await expect(first).toContainText("Administrative moderation action");
  const second = page.getByRole("row").nth(2);
  await expect(second).toContainText("USER_BLOCKED");
  await expect(second).toContainText("Repeated no-shows");
  await expect(second).toContainText("dana.donor@example.test");
  await expect(page.locator("body")).not.toContainText("never-expose");
});

test("a newly blocked donor is refused on protected actions with an existing session", async ({ page, browser, request }) => {
  const donor = await browser.newContext({ baseURL: origin });
  try {
    await donor.addCookies([{ name: "accessToken", value: "donor-access", url: origin }]);
    const toggle = () => donor.request.patch("/api/donor/profile", { headers: { origin }, data: { isAvailable: true } });
    const donorPage = await donor.newPage();
    expect((await toggle()).status()).toBe(200);
    await donorPage.goto("/donor");
    await expect(donorPage.getByRole("heading", { level: 1 })).toHaveText("Welcome, Fixture");

    await page.goto("/admin/users?searchTerm=dana");
    await page.getByRole("button", { name: "Block Dana Donor" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Confirm block" }).click();
    await expect(row(page, "Dana Donor")).toContainText("Blocked");

    // Same cookie, no new login: the service now refuses it.
    expect((await toggle()).status()).toBe(403);
    expect(
      (await donor.request.post(`/api/donor/requests/550e8400-e29b-41d4-a716-446655440000/accept`, { headers: { origin }, data: {} })).status(),
    ).toBe(403);
    expect(
      (await donor.request.patch(`/api/donor/assignments/950e8400-e29b-41d4-a716-000000000002`, { headers: { origin }, data: { status: "CANCELLED" } })).status(),
    ).toBe(403);
    await donorPage.goto("/donor/history");
    await expect(donorPage.getByRole("link", { name: "Return to login" })).toBeVisible();
    await expect(donorPage.getByRole("article")).toHaveCount(0);

    await page.getByRole("button", { name: "Unblock Dana Donor" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Confirm unblock" }).click();
    await expect(row(page, "Dana Donor")).toContainText("Active");
    expect((await toggle()).status()).toBe(200);
    expect((await moderations(request)).map((entry) => entry.status)).toEqual(["BLOCKED", "ACTIVE"]);
  } finally {
    await donor.close();
  }
});

test("moderation handler and list route validate origin, role, identifiers and bodies", async ({ page, context, request }) => {
  const patch = (id: string, headers: Record<string, string>, data: unknown) =>
    context.request.patch(`/api/admin/users/${id}/status`, { headers, data });
  expect((await patch(dana, { origin: "https://untrusted.test" }, { status: "BLOCKED" })).status()).toBe(403);
  expect((await patch("not-a-uuid", { origin }, { status: "BLOCKED" })).status()).toBe(400);
  expect((await patch(dana, { origin }, { status: "DELETED" })).status()).toBe(400);
  expect((await patch(dana, { origin }, { status: "BLOCKED", role: "ADMIN" })).status()).toBe(400);
  expect((await patch(dana, { origin }, { status: "BLOCKED", reason: "x".repeat(501) })).status()).toBe(400);
  expect((await patch(dana, { origin }, {})).status()).toBe(400);
  expect(await moderations(request)).toEqual([]);

  // The backend's own refusal (self-block) is passed through and nothing changes.
  const self = await patch("fixture-admin", { origin }, { status: "BLOCKED" });
  expect(self.status()).toBe(400);
  await context.clearCookies();
  expect((await patch(dana, { origin }, { status: "BLOCKED" })).status()).toBe(401);
  await context.addCookies([{ name: "accessToken", value: "donor-access", url: origin }]);
  expect((await patch(dana, { origin }, { status: "BLOCKED" })).status()).toBe(403);
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/donor$/);
  await context.clearCookies();
  await page.goto("/admin/users?status=BLOCKED");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fadmin%2Fusers%3Fstatus%3DBLOCKED/);
  expect((await moderations(request)).map((entry) => entry.id)).toEqual([]);
});

test("users list handles failures, forbidden access and slow loads", async ({ page, request }) => {
  await mode(request, "admin-list-error");
  await page.goto("/admin/users");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await mode(request, "data");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Showing 1 to 10 of 26 users.")).toBeVisible();
  await mode(request, "admin-list-forbidden");
  await page.goto("/admin/users");
  await expect(page.getByRole("heading", { name: "Account access unavailable" })).toBeVisible();
  await mode(request, "slow");
  await page.goto("/admin/users", { waitUntil: "commit" });
  await expect(page.getByRole("status", { name: "Loading users" })).toBeVisible();
  await expect(page.getByText("Showing 1 to 10 of 26 users.")).toBeVisible();
});
