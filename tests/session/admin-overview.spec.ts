import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const mode = (request: APIRequestContext, value: string) => request.get(`${fixture}/__home-mode/${value}`);

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: origin }]);
  await mode(request, "data");
});
test.afterEach(async ({ request }) => {
  await mode(request, "data");
});

const card = (page: Page, label: string) =>
  page.locator("dl").filter({ has: page.getByText(label, { exact: true }) }).locator("dd").first();

test("admin overview shows the API totals and matching accessible tables", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) errors.push(message.text());
  });
  await page.goto("/admin");
  await expect(page).toHaveTitle("Admin overview | Blood Emergency");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome, Fixture");

  // Every card is the API value, formatted, with nothing derived or invented.
  const expected: Record<string, string> = {
    "Total users": "1,234",
    Donors: "456",
    "Available donors": "321",
    "Blood requests": "78",
    "Active emergencies": "12",
    "Fulfilled requests": "40",
    "Completed donations": "55",
    "Completed payment volume": "98,765.5",
    "Completed payments": "21",
  };
  for (const [label, value] of Object.entries(expected)) await expect(card(page, label)).toHaveText(value);
  await expect(page.getByText("no historical trends are available")).toBeVisible();

  // Table alternatives list every known category in a fixed order; unknown API keys are ignored.
  const blood = page.getByRole("table", { name: "Requests by blood group" });
  await expect(blood).toBeVisible();
  await expect(blood.getByRole("row")).toHaveCount(9);
  await expect(blood.getByRole("row", { name: /^O\+ / })).toContainText("30");
  await expect(blood.getByRole("row", { name: /^O\+ / })).toContainText("38.5%");
  await expect(blood.getByRole("row", { name: /^A- / })).toContainText("0.0%");
  await expect(blood).not.toContainText("UNKNOWN_GROUP");
  const urgency = page.getByRole("table", { name: "Requests by urgency" });
  await expect(urgency.getByRole("row", { name: /^Urgent / })).toContainText("28");
  await expect(urgency.getByRole("row", { name: /^Critical / })).toContainText("10");
  await expect(urgency.getByRole("row", { name: /^Normal / })).toContainText("51.3%");

  // Charts load lazily in the browser and expose a text summary instead of unlabeled graphics.
  const charts = page.getByRole("img", { name: /^Requests by (blood group|urgency):/ });
  await expect(charts).toHaveCount(2);
  await expect(charts.first()).toHaveAttribute("aria-label", /O\+ 30/);
  await expect(page.locator("svg.recharts-surface").first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText("never-expose");
  expect(errors).toEqual([]);

  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    // Charts resize asynchronously after the viewport changes, so poll instead of measuring once.
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("chart code is not loaded outside the admin overview", async ({ page, context }) => {
  await context.clearCookies();
  await context.addCookies([{ name: "accessToken", value: "donor-access", url: origin }]);
  const scripts = new Set<string>();
  page.on("response", (response) => {
    if (response.url().includes("/_next/static/") && response.url().endsWith(".js")) scripts.add(response.url());
  });
  await page.goto("/donor");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(scripts.size).toBeGreaterThan(0);
  const loadsCharts = await page.evaluate(async (urls) => {
    for (const url of urls) if ((await (await fetch(url)).text()).includes("recharts-surface")) return true;
    return false;
  }, [...scripts]);
  expect(loadsCharts).toBe(false);
});

test("admin overview handles empty data, failures and other roles", async ({ page, context, request }) => {
  await mode(request, "admin-stats-empty");
  await page.goto("/admin");
  await expect(card(page, "Total users")).toHaveText("3");
  await expect(page.getByText("No requests yet")).toHaveCount(2);
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("img", { name: /^Requests by/ })).toHaveCount(0);

  await mode(request, "admin-stats-error");
  await page.goto("/admin");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await mode(request, "data");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(card(page, "Total users")).toHaveText("1,234");

  await mode(request, "admin-stats-forbidden");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Your account cannot open this workspace" })).toBeVisible();
  await mode(request, "data");

  await mode(request, "slow");
  await page.goto("/admin", { waitUntil: "commit" });
  await expect(page.getByRole("status", { name: "Loading platform data" })).toBeVisible();
  await expect(card(page, "Total users")).toHaveText("1,234");
  await mode(request, "data");

  await context.clearCookies();
  await context.addCookies([{ name: "accessToken", value: "donor-access", url: origin }]);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/donor$/);
  await context.clearCookies();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?/);
});
