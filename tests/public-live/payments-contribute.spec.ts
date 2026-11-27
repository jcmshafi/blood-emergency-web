import { test, expect } from "@playwright/test";

// Opt-in: each run creates one PENDING Stripe test-mode payment record. Nothing is paid.
test.skip(!process.env.LIVE_STRIPE, "Set LIVE_STRIPE=1 to create a real Stripe test-mode checkout");

test("live contribution form reaches real Stripe test-mode Checkout with one submission", async ({ page, context }) => {
  const login = await context.request.post("/api/auth/demo", {
    headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" },
  });
  expect(login.ok()).toBe(true);
  await page.goto("/recipient/requests?status=OPEN");
  const href = await page.locator('article a[href^="/recipient/requests/"]').first().getAttribute("href");
  const path = href!.split("?")[0];
  await page.goto(path);
  await page.getByRole("link", { name: "Contribute to transport" }).click();
  await page.getByLabel(/Amount \(BDT\)/).fill("150.50");
  let posts = 0;
  page.on("request", (req) => { if (req.method() === "POST" && req.url().endsWith("/contribute")) posts++; });
  await page.getByRole("button", { name: "Continue to Stripe" }).dblclick();
  await page.waitForURL(/^https:\/\/checkout\.stripe\.com\//, { timeout: 45_000 });
  expect(posts).toBe(1);
  expect(page.url()).toContain("cs_test_");
  await expect(page.getByText(/150\.50/).first()).toBeVisible({ timeout: 30_000 });
});
