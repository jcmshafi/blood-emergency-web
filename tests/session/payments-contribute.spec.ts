import { test, expect, type APIRequestContext, type BrowserContext } from "@playwright/test";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const open = "550e8400-e29b-41d4-a716-446655440000";
const cancelled = "550e8400-e29b-41d4-a716-446655440003";
const mode = (request: APIRequestContext, value: string) => request.get(`${fixture}/__home-mode/${value}`);
type PaymentCall = { token: string; key: string; body: { requestId: string; amount: string } & Record<string, unknown> };
const payments = async (request: APIRequestContext) => (await (await request.get(`${fixture}/__payments`)).json()) as PaymentCall[];
const as = async (context: BrowserContext, token: string) => {
  await context.clearCookies();
  await context.addCookies([{ name: "accessToken", value: token, url: origin }]);
};

test.beforeEach(async ({ context, request }) => {
  await as(context, "recipient-access");
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});

test("recipient reaches the contribution form from the request, and cancelled requests offer none", async ({ page }) => {
  await page.goto(`/recipient/requests/${open}`);
  await page.getByRole("link", { name: "Contribute to transport" }).click();
  await expect(page).toHaveURL(`/recipient/requests/${open}/contribute`);
  await expect(page.getByRole("heading", { level: 1, name: "Contribute to transport support" })).toBeVisible();
  await expect(page).toHaveTitle("Contribute to transport support | Blood Emergency");
  await expect(page.getByText("Owner detail patient")).toBeVisible();
  await expect(page.getByText("never affects the request", { exact: false })).toBeVisible();
  await expect(page.getByRole("form", { name: "Contribute with Stripe" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to request" })).toHaveAttribute("href", `/recipient/requests/${open}`);

  await page.goto(`/recipient/requests/${cancelled}`);
  await expect(page.getByRole("link", { name: "Contribute to transport" })).toHaveCount(0);
  await page.goto(`/recipient/requests/${cancelled}/contribute`);
  await expect(page.getByText("This request is cancelled, so it cannot receive contributions.")).toBeVisible();
  await expect(page.getByRole("form", { name: "Contribute with Stripe" })).toHaveCount(0);

  await page.goto("/recipient/requests/not-a-uuid/contribute");
  await expect(page.getByRole("heading", { name: /unavailable|not found/i }).first()).toBeVisible();
});

test("invalid amounts are rejected in the browser before any payment is created", async ({ page, request }) => {
  await page.goto(`/recipient/requests/${open}/contribute`);
  const amount = page.getByLabel(/Amount \(BDT\)/);
  const submit = page.getByRole("button", { name: "Continue to Stripe" });
  for (const bad of ["", "9.99", "150.555", "abc", "-5", "500000.01", "1e3"]) {
    await amount.fill(bad);
    await submit.click();
    await expect(page.getByText(/Enter an amount|between 10\.00/).first(), bad).toBeVisible();
  }
  expect(await payments(request)).toHaveLength(0);
});

test("a valid contribution creates exactly one backend attempt and goes to Stripe Checkout", async ({ page, request }) => {
  await page.goto(`/recipient/requests/${open}/contribute`);
  await page.getByLabel(/Amount \(BDT\)/).fill("150.50");
  const submit = page.getByRole("button", { name: "Continue to Stripe" });
  await submit.dblclick();
  await expect(page).toHaveURL(/localhost:13035\/__stripe\/checkout\?session=cs_test_FX1$/);
  const sent = await payments(request);
  expect(sent).toHaveLength(1);
  expect(sent[0].token).toBe("recipient-access");
  expect(sent[0].body).toEqual({ requestId: open, amount: "150.50" });
  expect(sent[0].key).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
});

test("failed starts allow a fresh attempt; unconfirmed starts reuse the same attempt", async ({ page, request }) => {
  await page.goto(`/recipient/requests/${open}/contribute`);
  const amount = page.getByLabel(/Amount \(BDT\)/);
  const submit = page.getByRole("button", { name: "Continue to Stripe" });

  await mode(request, "pay-unavailable");
  await amount.fill("200");
  await submit.click();
  await expect(page.getByRole("alert").filter({ hasText: "Payments are temporarily unavailable" })).toBeVisible();
  await expect(page).toHaveURL(/\/contribute$/);

  await mode(request, "pay-fail");
  await submit.click();
  await expect(page.getByRole("alert").filter({ hasText: "could not start checkout" })).toBeVisible();

  // The failed attempt is final, so the retry carries a new attempt key and succeeds.
  await mode(request, "data");
  await submit.click();
  await expect(page).toHaveURL(/__stripe\/checkout/);
  const sent = await payments(request);
  expect(sent.map((call) => call.body.amount)).toEqual(["200", "200", "200"]);
  expect(sent[1].key).not.toBe(sent[2].key);
});

test("a still-preparing attempt is retried with the same key and never navigates", async ({ page, request }) => {
  await mode(request, "pay-preparing");
  await page.goto(`/recipient/requests/${open}/contribute`);
  await page.getByLabel(/Amount \(BDT\)/).fill("75.25");
  const submit = page.getByRole("button", { name: "Continue to Stripe" });
  await submit.click();
  await expect(page.getByRole("alert").filter({ hasText: "still being prepared" })).toBeVisible();
  await submit.click();
  await expect(page.getByRole("alert").filter({ hasText: "still being prepared" })).toBeVisible();
  const sent = await payments(request);
  expect(sent).toHaveLength(2);
  expect(sent[0].key).toBe(sent[1].key);
  await expect(page).toHaveURL(/\/contribute$/);

  // Changing the amount is a different attempt, so it gets a different key.
  await page.getByLabel(/Amount \(BDT\)/).fill("80");
  await submit.click();
  await expect(page.getByRole("alert").filter({ hasText: "still being prepared" })).toBeVisible();
  expect((await payments(request))[2].key).not.toBe(sent[0].key);
});

// A lookalike Stripe host, and the backend's own host, are both refused.
for (const gateway of ["pay-untrusted", "pay-untrusted-api"]) {
  test(`an unexpected gateway address is refused and the browser stays on the page (${gateway})`, async ({ page, request }) => {
    await mode(request, gateway);
    await page.goto(`/recipient/requests/${open}/contribute`);
    await page.getByLabel(/Amount \(BDT\)/).fill("100");
    // Scoped to the form message; Next adds its own empty alert region.
    const response = page.waitForResponse((res) => res.url().endsWith("/contribute") && res.request().method() === "POST");
    await page.getByRole("button", { name: "Continue to Stripe" }).click();
    expect((await response).status()).toBe(502);
    await expect(page.getByRole("alert").filter({ hasText: "could not start checkout" })).toBeVisible();
    await expect(page).toHaveURL(/\/contribute$/);
    await expect(page.locator("body")).not.toContainText("evil.example.com");
  });
}

test("an unreadable backend reply is unconfirmed, so the retry keeps the same attempt key", async ({ page, request }) => {
  await mode(request, "pay-garbled");
  await page.goto(`/recipient/requests/${open}/contribute`);
  await page.getByLabel(/Amount \(BDT\)/).fill("120");
  const submit = page.getByRole("button", { name: "Continue to Stripe" });
  await submit.click();
  await expect(page.getByRole("alert").filter({ hasText: "could not confirm" })).toBeVisible();
  await mode(request, "data");
  await submit.click();
  await expect(page).toHaveURL(/__stripe\/checkout/);
  const sent = await payments(request);
  expect(sent).toHaveLength(2);
  expect(sent[0].key).toBe(sent[1].key);
});

test("admin contributes from request management through the admin handler", async ({ page, context, request }) => {
  await as(context, "admin-access");
  await page.goto(`/admin/requests/${open}`);
  await page.getByRole("link", { name: "Contribute to transport" }).click();
  await expect(page).toHaveURL(`/admin/requests/${open}/contribute`);
  await expect(page.getByRole("link", { name: "Back to request" })).toHaveAttribute("href", `/admin/requests/${open}`);
  await page.getByLabel(/Amount \(BDT\)/).fill("500");
  await page.getByRole("button", { name: "Continue to Stripe" }).click();
  await expect(page).toHaveURL(/__stripe\/checkout/);
  const sent = await payments(request);
  expect(sent).toHaveLength(1);
  expect(sent[0].token).toBe("admin-access");
});

test("contribution handlers are role-scoped, strict and origin-checked", async ({ context, request }) => {
  const headers = { origin };
  const body = { amount: "150.50", idempotencyKey: "attempt-key-0000001" };
  const recipientPost = (data: unknown, h: Record<string, string> = headers, target = open) =>
    context.request.post(`/api/blood-requests/${target}/contribute`, { headers: h, data });
  const adminPost = (data: unknown, h: Record<string, string> = headers, target = open) =>
    context.request.post(`/api/admin/requests/${target}/contribute`, { headers: h, data });

  expect((await recipientPost(body, { origin: "https://untrusted.test" })).status()).toBe(403);
  expect((await recipientPost(body, headers, "not-a-uuid")).status()).toBe(400);
  for (const bad of [
    { ...body, payerId: "someone-else" },
    { ...body, status: "COMPLETED" },
    { ...body, amount: "9.99" },
    { ...body, amount: 150.5 },
    { ...body, idempotencyKey: "short" },
    { amount: "150.50" },
  ]) {
    expect((await recipientPost(bad)).status(), JSON.stringify(bad)).toBe(400);
  }
  expect((await recipientPost(body, headers, cancelled)).status()).toBe(409);
  expect(await payments(request)).toHaveLength(0);

  // Wrong roles and signed-out callers.
  expect((await adminPost(body)).status()).toBe(403);
  await as(context, "admin-access");
  expect((await recipientPost(body)).status()).toBe(403);
  await as(context, "donor-access");
  expect((await recipientPost(body)).status()).toBe(403);
  expect((await adminPost(body)).status()).toBe(403);
  await context.clearCookies();
  expect((await recipientPost(body)).status()).toBe(401);
  expect((await adminPost(body)).status()).toBe(401);
  expect(await payments(request)).toHaveLength(0);

  // The success response carries only what the browser needs.
  await as(context, "recipient-access");
  const ok = await recipientPost(body);
  expect(ok.status()).toBe(200);
  expect(ok.headers()["cache-control"]).toBe("no-store");
  const data = (await ok.json()).data;
  expect(Object.keys(data).sort()).toEqual(["checkoutUrl", "paymentId", "status"]);
  expect(JSON.stringify(data)).not.toContain("never-expose");
});

test("contribution pages are closed to other roles, fit small screens and do not block request work", async ({ page, context, request }) => {
  await as(context, "donor-access");
  await page.goto(`/recipient/requests/${open}/contribute`);
  await expect(page.getByRole("form", { name: "Contribute with Stripe" })).toHaveCount(0);
  await page.goto(`/admin/requests/${open}/contribute`);
  await expect(page.getByRole("form", { name: "Contribute with Stripe" })).toHaveCount(0);
  await as(context, "admin-access");
  await page.goto(`/recipient/requests/${open}/contribute`);
  await expect(page).toHaveURL(/\/admin$/);

  // Payments being down leaves the request itself fully usable.
  await as(context, "recipient-access");
  await mode(request, "pay-unavailable");
  await page.goto(`/recipient/requests/${open}`);
  await expect(page.getByRole("link", { name: "Edit request", exact: true })).toBeVisible();
  await page.goto(`/recipient/requests/${open}/contribute`);
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), { message: `${width}px` }).toBe(true);
  }
});
