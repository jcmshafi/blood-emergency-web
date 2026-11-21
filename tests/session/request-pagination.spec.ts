import { test, expect } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  await request.get("http://127.0.0.1:13035/__home-mode/pagination");
});
test.afterEach(async ({ request }) => {
  await request.get("http://127.0.0.1:13035/__home-mode/data");
});

test("pagination and sort preserve URL state, history and reset the page after filter changes", async ({ page }) => {
  await page.goto("/requests?limit=5");
  const cards = page.getByRole("article");
  const navigation = page.getByRole("navigation", { name: "Request pagination" });
  await expect(cards).toHaveCount(5);
  await expect(cards.first().getByRole("heading")).toHaveText("Patient 23");
  await expect(navigation.getByText("Previous", { exact: true })).toHaveAttribute("aria-disabled", "true");
  await navigation.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/limit=5&page=2$/);
  await expect(cards.first().getByRole("heading")).toHaveText("Patient 18");
  await page.reload();
  await expect(page.getByText("Page 2 of 5", { exact: true })).toBeVisible();
  await page.goBack();
  await expect(cards.first().getByRole("heading")).toHaveText("Patient 23");
  await page.goForward();
  await expect(cards.first().getByRole("heading")).toHaveText("Patient 18");
  await page.getByLabel("Sort order", { exact: true }).selectOption("asc");
  await expect(page).toHaveURL(/sortOrder=asc&limit=5$/);
  await expect(cards.first().getByRole("heading")).toHaveText("Patient 01");
  await navigation.getByRole("link", { name: "Next", exact: true }).click();
  await page.getByLabel("Blood group", { exact: true }).selectOption("A_POSITIVE");
  await expect(page).toHaveURL(/bloodGroup=A_POSITIVE&sortOrder=asc&limit=5$/);
  await expect(cards.first().getByRole("heading")).toHaveText("Patient 02");
  await page.getByLabel("Sort by", { exact: true }).selectOption("unitsNeeded");
  await expect(page).toHaveURL(/sortBy=unitsNeeded/);
  await page.getByLabel("Sort order", { exact: true }).selectOption("desc");
  await expect(cards.first().getByRole("heading")).toHaveText("Patient 22");
  await page.getByLabel("Requests per page", { exact: true }).selectOption("20");
  await expect(cards).toHaveCount(11);
  await expect(navigation).toHaveCount(0);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(cards).toHaveCount(20);
  await expect(page.getByLabel("Sort by", { exact: true })).toHaveValue("unitsNeeded");
  await expect(page.getByLabel("Requests per page", { exact: true })).toHaveValue("20");
});

test("invalid paging defaults safely and out-of-range pages recover without losing filters", async ({ page }) => {
  await page.goto("/requests?page=0&limit=bad&sortBy=password&sortOrder=wrong");
  await expect(page.getByRole("article")).toHaveCount(10);
  await expect(page.getByLabel("Sort by", { exact: true })).toHaveValue("createdAt");
  await expect(page.getByLabel("Sort order", { exact: true })).toHaveValue("desc");
  await expect(page.getByLabel("Requests per page", { exact: true })).toHaveValue("10");
  await page.goto("/requests?bloodGroup=A_POSITIVE&limit=5&page=999");
  await expect(page).toHaveURL(/bloodGroup=A_POSITIVE&limit=5&page=3$/);
  await expect(page.getByText("Showing 11 to 11 of 11 requests.")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Request pagination" }).getByText("Next", { exact: true })).toHaveAttribute("aria-disabled", "true");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto("/requests?status=CANCELLED&limit=5&page=99");
  await expect(page).toHaveURL(/status=CANCELLED&limit=5$/);
  await expect(page.getByText("No matching requests", { exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Request pagination" })).toHaveCount(0);
});
