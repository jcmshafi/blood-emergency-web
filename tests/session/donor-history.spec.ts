import { test, expect } from "@playwright/test";

test("donor overview and history use backend summary, URL state, empty and error states", async ({ page, context, request }) => {
  const mode = (value: string) => request.get(`http://127.0.0.1:13035/__home-mode/${value}`);
  const login = async (value: string) => {
    await context.clearCookies();
    await context.addCookies([{ name: "accessToken", value, url: "http://localhost:3101" }]);
  };
  const queries = async () => (await (await request.get("http://127.0.0.1:13035/__history-queries")).json()) as Record<string, string>[];
  const card = (label: string) => page.locator("dl").filter({ hasText: label }).locator("dd").first();
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) errors.push(message.text());
  });
  try {
    await mode("data");
    await login("donor-access");

    // Overview: global totals, eligibility, recent preview limited to 5.
    await page.goto("/donor");
    await expect(page).toHaveTitle("Donor overview | Blood Emergency");
    await expect(card("Donations completed")).toHaveText("7");
    await expect(card("Accepted requests")).toHaveText("12");
    await expect(page.getByText("Eligible now")).toBeVisible();
    await expect(page.getByText("13 Apr 2026")).toBeVisible();
    await expect(page.getByText("Your latest 5 of 12 assignments.")).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(5);

    // History: defaults, pagination, summary independent of page and filter.
    await page.goto("/donor/history");
    await expect(page).toHaveTitle("Donation history | Blood Emergency");
    await expect(page.getByText("Showing 1 to 10 of 12 assignments.")).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(10);
    await page.getByRole("link", { name: "Next" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText("Showing 11 to 12 of 12 assignments.")).toBeVisible();
    await expect(card("Accepted")).toHaveText("12");

    // Filters write to the URL and reset the page; summary stays global.
    await page.getByLabel("Status").selectOption("CANCELLED");
    await expect(page).toHaveURL(/status=CANCELLED/);
    await expect(page).not.toHaveURL(/page=/);
    await expect(page.getByText("Showing 1 to 2 of 2 matching assignments.")).toBeVisible();
    await expect(card("Accepted")).toHaveText("12");
    await page.getByLabel("Sort order").selectOption("asc");
    await expect(page).toHaveURL(/sortOrder=asc/);
    const sent = (await queries()).at(-1)!;
    expect(sent).toMatchObject({ status: "CANCELLED", sortOrder: "asc", sortBy: "createdAt", limit: "10", page: "1" });
    expect(sent).not.toHaveProperty("donorId");
    await page.goBack();
    await expect(page).not.toHaveURL(/sortOrder=asc/);

    // Invalid parameters fall back instead of failing; out-of-range page redirects.
    await page.goto("/donor/history?status=BOGUS&limit=999&page=abc");
    await expect(page.getByText("Showing 1 to 10 of 12 assignments.")).toBeVisible();
    await page.goto("/donor/history?page=99");
    await expect(page).toHaveURL(/page=2/);

    // Responsive layout.
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }

    // Failure then recovery.
    await mode("error");
    await page.goto("/donor/history");
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
    await mode("data");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("article")).toHaveCount(10);

    // Donor without history: honest empty states, zero totals, no other donor's data.
    await login("donor-empty");
    await page.goto("/donor");
    await expect(page.getByText("No donations yet", { exact: true })).toBeVisible();
    await expect(card("Accepted requests")).toHaveText("0");
    await expect(page.getByText("None recorded")).toBeVisible();
    await page.goto("/donor/history");
    await expect(page.getByText("No donations yet", { exact: true })).toBeVisible();
    await expect(page.getByText("History patient 1", { exact: true })).toHaveCount(0);

    // Revoked API access never shows stale data; wrong role is redirected.
    await login("donor-access");
    await mode("donor-forbidden");
    await page.goto("/donor/history");
    await expect(page.getByRole("heading", { name: "Account access unavailable" })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
    await mode("data");
    await login("recipient-access");
    await page.goto("/donor/history");
    await expect(page).toHaveURL(/\/recipient$/);
    expect(errors).toEqual([]);
  } finally {
    await mode("data");
  }
});
