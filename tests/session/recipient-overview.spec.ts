import { test, expect } from "@playwright/test";

test("recipient overview uses global counts, recovers errors and isolates account changes", async ({ page, context, request }) => {
  const mode = (value: string) => request.get(`http://127.0.0.1:13035/__home-mode/${value}`);
  const login = async (value: string) => {
    await context.clearCookies();
    await context.addCookies([{ name: "accessToken", value, url: "http://localhost:3101" }]);
  };
  const errors: string[] = [];
  page.on("console", message => {
    if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) errors.push(message.text());
  });
  try {
    await login("recipient-access");
    await mode("slow");
    await page.goto("/recipient", { waitUntil: "commit" });
    await expect(page.getByRole("status").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your request summary" })).toBeVisible();
    await expect(page.locator("dl").filter({ hasText: "Total requests" }).locator("dd").first()).toHaveText("12");
    await expect(page.getByText("Your latest 3 of 12 requests.")).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(3);
    await expect(page).toHaveTitle("Recipient overview | Blood Emergency");
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await mode("error"); await page.reload();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByText("Your latest 3 of 12 requests.")).toHaveCount(0);
    await mode("data"); await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("Your latest 3 of 12 requests.")).toBeVisible();
    await login("recipient-second"); await page.reload();
    await expect(page.getByText("No requests yet", { exact: true })).toBeVisible();
    await expect(page.locator("dl").filter({ hasText: "Total requests" }).locator("dd").first()).toHaveText("0");
    await expect(page.getByText("Owned patient 1", { exact: true })).toHaveCount(0);
    await login("recipient-access"); await mode("recipient-forbidden"); await page.reload();
    await expect(page.getByRole("heading", { name: "Your account cannot open this workspace" })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
    await mode("data"); await login("admin-access"); await page.goto("/recipient");
    await expect(page).toHaveURL(/\/admin$/);
    expect(errors).toEqual([]);
  } finally { await mode("data"); }
});
