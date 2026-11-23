import { test, expect } from "@playwright/test";

test("owned request list preserves filters, pagination and summaries without crossing accounts", async ({ page, context, request }) => {
  const mode = (value: string) => request.get(`http://127.0.0.1:13035/__home-mode/${value}`);
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: "http://localhost:3101" }]);
  try {
    await mode("owned-pagination");
    await page.goto("/recipient/requests?limit=5");
    const cards = page.getByRole("article");
    const total = page.locator("dl").filter({ hasText: "Total requests" }).locator("dd").first();
    await expect(cards).toHaveCount(5);
    await expect(total).toHaveText("12");
    await expect(page.getByRole("link", { name: "Sign in as a donor" })).toHaveCount(0);
    await page.getByRole("link", { name: "Next", exact: true }).click();
    await expect(page).toHaveURL(/\/recipient\/requests\?limit=5&page=2$/);
    await page.getByLabel("Status", { exact: true }).selectOption("OPEN");
    await expect(page).toHaveURL(/\/recipient\/requests\?status=OPEN&limit=5$/);
    await expect(total).toHaveText("12");
    await expect(page.getByText("Showing 1 to 5 of 7 matching requests.")).toBeVisible();
    await page.getByLabel("Sort order", { exact: true }).selectOption("asc");
    await expect(cards.first().getByRole("heading")).toHaveText("Owned patient 1");
    await page.reload();
    await expect(page.getByLabel("Status", { exact: true })).toHaveValue("OPEN");
    await page.getByRole("link", { name: "Next", exact: true }).click();
    await expect(cards).toHaveCount(2);
    await page.goBack();
    await expect(cards).toHaveCount(5);
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    const filteredUrl = page.url();
    await mode("error"); await page.reload();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await mode("owned-pagination"); await page.getByRole("button", { name: "Try again" }).click();
    await expect(page).toHaveURL(filteredUrl);
    await expect(cards).toHaveCount(5);
    await page.goto("/recipient/requests?requesterId=someone&page=99&limit=5");
    await expect(page).toHaveURL(/\/recipient\/requests\?limit=5&page=3$/);
    const queries = await (await request.get("http://127.0.0.1:13035/__request-queries")).json();
    expect(queries.every((query: Record<string, string>) => !("requesterId" in query))).toBe(true);
    await page.goto("/recipient/requests?searchTerm=does-not-exist");
    await expect(page.getByText("No matching requests", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "View all my requests" }).click();
    await expect(page).toHaveURL(/\/recipient\/requests$/);
    await context.clearCookies();
    await context.addCookies([{ name: "accessToken", value: "recipient-second", url: "http://localhost:3101" }]);
    await page.reload();
    await expect(page.getByText("No requests yet", { exact: true })).toBeVisible();
    await expect(total).toHaveText("0");
    await expect(cards).toHaveCount(0);
  } finally { await mode("data"); }
});
