import { test, expect, type BrowserContext } from "@playwright/test";
import { paymentListSchema } from "../../features/payments/records";

const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
async function signIn(context: BrowserContext) {
  const login = await context.request.post("/api/auth/demo", {
    headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" },
  });
  expect(login.ok()).toBe(true);
  return (await context.cookies()).find((cookie) => cookie.name === "accessToken")!.value;
}

test("live payment history matches the payer's API records, including detail", async ({ page, context, request }) => {
  const token = await signIn(context);
  const response = await request.get(`${api}/payments/mine?limit=50&page=1&sortBy=createdAt&sortOrder=desc`, { headers: { authorization: `Bearer ${token}` } });
  expect(response.ok()).toBe(true);
  // Parsing every real row (legacy ones included) with the client contract is the compatibility check.
  const data = paymentListSchema.parse((await response.json()).data);
  console.log("live records:", JSON.stringify(data.result.reduce<Record<string, number>>((all, row) => {
    const key = `${row.paymentMethod}:${row.status}`;
    all[key] = (all[key] ?? 0) + 1;
    return all;
  }, {})));
  await page.goto("/recipient/payments?limit=50");
  await expect(page.getByRole("article")).toHaveCount(data.result.length);
  const targets = [data.result[0], data.result.find((row) => row.paymentMethod === "BKASH")].filter(Boolean);
  for (const row of targets) {
    await page.goto(`/recipient/payments/${row!.id}`);
    await expect(page.getByRole("heading", { level: 1, name: "Payment details" })).toBeVisible();
    await expect(page.getByText(`${row!.currency} ${row!.amount}`)).toBeVisible();
  }
});

// Opt-in: creates one Stripe test-mode checkout and cancels it. Nothing is paid.
test("live unpaid checkout is cancelled from the cancel page after Stripe confirms it", async ({ page, context, request }) => {
  test.skip(!process.env.LIVE_STRIPE, "Set LIVE_STRIPE=1 to create and cancel a real Stripe test-mode checkout");
  const token = await signIn(context);
  await page.goto("/recipient/requests?status=OPEN");
  const href = await page.locator('article a[href^="/recipient/requests/"]').first().getAttribute("href");
  await page.goto(`${href!.split("?")[0]}/contribute`);
  await page.getByLabel(/Amount \(BDT\)/).fill("160.00");
  await page.getByRole("button", { name: "Continue to Stripe" }).click();
  await page.waitForURL(/^https:\/\/checkout\.stripe\.com\//, { timeout: 45_000 });

  const response = await request.get(`${api}/payments/mine?limit=1&sortBy=createdAt&sortOrder=desc`, { headers: { authorization: `Bearer ${token}` } });
  const [created] = paymentListSchema.parse((await response.json()).data).result;
  expect(created.status).toBe("PENDING");
  expect(created.amount).toBe("160.00");

  // A forged success URL shows the real, unpaid state.
  await page.goto(`/payment/success?payment=${created.id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Payment not confirmed yet" })).toBeVisible();
  await page.goto(`/payment/cancel?payment=${created.id}`);
  await page.getByRole("button", { name: "Cancel this payment" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Payment cancelled" })).toBeVisible({ timeout: 30_000 });
  await page.goto("/recipient/payments?status=CANCELLED&limit=50");
  await expect(page.locator(`a[href="/recipient/payments/${created.id}"]`)).toBeVisible();
  console.log("cancelled live test payment:", created.id);
});
