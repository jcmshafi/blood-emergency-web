import { test, expect } from "@playwright/test";

test("request listing handles real-shaped statuses, loading, empty and failed reads with retry", async ({ page, request }) => {
  const mode = (value: string) => request.get(`http://127.0.0.1:13035/__home-mode/${value}`);
  try {
    await mode("slow");
    await page.goto("/requests", { waitUntil: "commit" });
    await expect(page.getByRole("status", { name: "Loading blood requests" })).toBeVisible();
    await expect(page.getByText("Showing 1 to 4 of 4 requests.")).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(4);
    await expect(page.getByRole("link", { name: "Sign in as a donor" })).toHaveCount(1);
    await expect(page.getByText("This request is closed.", { exact: true })).toHaveCount(2);
    await expect(page.getByText("Donor coordination is in progress.")).toBeVisible();
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Blood requests" })).toHaveAttribute("aria-current", "page");
    await mode("empty");
    await page.reload();
    await expect(page.getByText("No requests yet", { exact: true })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
    await mode("error");
    await page.reload();
    await expect(page.getByRole("button", { name: "Try again", exact: true })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
    await mode("data");
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(page.getByRole("article")).toHaveCount(4);
    await page.getByRole("link", { name: "Sign in as a donor" }).click();
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fdonor$/);
  } finally {
    await mode("data");
  }
});
