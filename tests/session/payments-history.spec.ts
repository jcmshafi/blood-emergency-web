import { test, expect, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const requestId = "550e8400-e29b-41d4-a716-446655440000";
const id = (n: number) => `d50e8400-e29b-41d4-a716-${String(n).padStart(12, "0")}`;
const pending = id(1), completed = id(2), failed = id(3), cancelled = id(4), legacy = id(5);
const mode = (request: APIRequestContext, value: string) => request.get(`${fixture}/__home-mode/${value}`);
const setStatus = (request: APIRequestContext, payment: string, status: string) => request.get(`${fixture}/__payment-status/${payment}/${status}`);
const read = async (request: APIRequestContext, name: string) => (await (await request.get(`${fixture}/__payment-${name}`)).json()) as Record<string, string>[];
const as = async (context: BrowserContext, token: string) => {
  await context.clearCookies();
  await context.addCookies([{ name: "accessToken", value: token, url: origin }]);
};
const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
const noOverflow = async (page: Page) => {
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), { message: `${page.url()} ${width}px` }).toBe(true);
  }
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

test("payments are reached from the sidebar, with URL filters, paging, legacy rows and no payer data", async ({ page, request }) => {
  await page.goto("/recipient");
  await page.getByRole("navigation", { name: "Recipient navigation" }).getByRole("link", { name: "Payments", exact: true }).click();
  await expect(page).toHaveURL("/recipient/payments");
  await expect(heading(page, "Payments")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(10);
  await expect(page.getByText("Showing 1 to 10 of 12 payments.")).toBeVisible();
  await page.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL("/recipient/payments?page=2");
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByLabel("Status", { exact: true }).selectOption("FAILED");
  await expect(page).toHaveURL("/recipient/payments?status=FAILED");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.reload();
  await expect(page.getByLabel("Status", { exact: true })).toHaveValue("FAILED");
  await page.goBack();
  await expect(page).toHaveURL("/recipient/payments?page=2");
  await page.goto("/recipient/payments?sortBy=amountMinor&sortOrder=asc&limit=5");
  await expect(page.getByRole("article").first()).toContainText("BDT 100.00");
  await expect(page.getByRole("article").last()).toContainText("bKash (earlier record)");
  // Out-of-range pages are corrected; tampered parameters never reach the API.
  await page.goto("/recipient/payments?page=99&limit=5&payerId=someone&sortBy=payerId");
  await expect(page).toHaveURL("/recipient/payments?limit=5&page=3");
  for (const query of await read(request, "queries")) {
    expect(Object.keys(query).every((key) => ["page", "limit", "sortBy", "sortOrder", "status"].includes(key))).toBe(true);
  }
  expect(await page.content()).not.toContain("never-expose");
  await noOverflow(page);
});

test("empty and failed history reads are explained and recoverable", async ({ page, request }) => {
  await mode(request, "pay-history-empty");
  await page.goto("/recipient/payments");
  await expect(page.getByText("No payments yet", { exact: true })).toBeVisible();
  await mode(request, "pay-history-error");
  await page.reload();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await mode(request, "data");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("article")).toHaveCount(10);
});

test("payment detail shows verified records, reads legacy bKash, and hides other payers' records", async ({ page, context }) => {
  await page.goto(`/recipient/payments/${completed}`);
  await expect(page.getByText("pi_REC2")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel this payment" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "View request" })).toHaveAttribute("href", `/recipient/requests/${requestId}`);
  await page.goto(`/recipient/payments/${legacy}`);
  await expect(page.getByText("bKash (earlier record)")).toBeVisible();
  await expect(page.getByText("TRX-LEGACY")).toBeVisible();
  await page.goto(`/recipient/payments/${failed}`);
  await expect(page.getByText("Checkout session expired")).toBeVisible();
  expect(await page.content()).not.toContain("never-expose");
  await noOverflow(page);

  await as(context, "recipient-second");
  await page.goto("/recipient/payments");
  await expect(page.getByText("No payments yet", { exact: true })).toBeVisible();
  for (const target of [completed, "d50e8400-e29b-41d4-a716-999999999999", "not-a-uuid"]) {
    await page.goto(`/recipient/payments/${target}`);
    await expect(heading(page, "Payment unavailable"), target).toBeVisible();
    await expect(page.getByText("pi_REC2")).toHaveCount(0);
    await expect(page.getByText("Payment patient")).toHaveCount(0);
  }
});

test("outcome pages show backend status, so a forged success URL cannot claim success", async ({ page }) => {
  const cases = [
    [pending, "Payment not confirmed yet"], [completed, "Payment completed"], [failed, "Payment failed"], [cancelled, "Payment cancelled"],
  ] as const;
  for (const route of ["success", "cancel", "failure"]) {
    for (const [payment, title] of cases) {
      await page.goto(`/payment/${route}?payment=${payment}&status=COMPLETED`);
      await expect(heading(page, title), `${route} ${title}`).toBeVisible();
    }
  }
  await page.goto(`/payment/success?payment=${failed}`);
  await expect(page.getByRole("link", { name: "Try again" })).toHaveAttribute("href", `/recipient/requests/${requestId}/contribute`);
  await expect(page.getByRole("link", { name: "Back to request" })).toHaveAttribute("href", `/recipient/requests/${requestId}`);
  await expect(page.getByRole("link", { name: "View payment record" })).toHaveAttribute("href", `/recipient/payments/${failed}`);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await noOverflow(page);
  for (const query of ["", "?payment=nope", `?payment=${completed}&payment=${pending}`]) {
    await page.goto(`/payment/success${query}`);
    await expect(heading(page, "Payment unavailable"), query).toBeVisible();
  }
});

test("outcome pages respect roles, and an expired session returns to the same payment", async ({ page, context }) => {
  await as(context, "admin-access");
  await page.goto(`/payment/success?payment=${completed}`);
  await expect(page.getByRole("link", { name: "Back to request" })).toHaveAttribute("href", `/admin/requests/${requestId}`);
  await expect(page.getByRole("link", { name: "View payment record" })).toHaveCount(0);
  for (const token of ["recipient-second", "donor-access"]) {
    await as(context, token);
    await page.goto(`/payment/success?payment=${completed}`);
    if (token === "recipient-second") await expect(heading(page, "Payment unavailable")).toBeVisible();
    await expect(page.getByText("pi_REC2")).toHaveCount(0);
  }
  await context.clearCookies();
  await page.goto(`/payment/success?payment=${completed}`);
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe(`/payment/success?payment=${completed}`);
  // An expired access token with a refresh token is restored and lands on the same payment.
  await context.addCookies([{ name: "refreshToken", value: "recipient-refresh", url: origin }]);
  await page.goto(`/payment/success?payment=${completed}`);
  await expect(heading(page, "Payment completed")).toBeVisible();
  await expect(page).toHaveURL(`/payment/success?payment=${completed}`);
});

test("a delayed webhook is picked up by automatic checks", async ({ page, request }) => {
  await page.clock.install();
  await page.goto(`/payment/success?payment=${pending}`);
  await expect(heading(page, "Payment not confirmed yet")).toBeVisible();
  await expect(page.getByRole("button", { name: "Check status now" })).toBeEnabled();
  await setStatus(request, pending, "COMPLETED");
  await page.clock.runFor(5_100);
  await expect(heading(page, "Payment completed")).toBeVisible();
});

test("automatic checks stop after six attempts and a manual check remains", async ({ page, request }) => {
  let checks = 0;
  page.on("request", (req) => { if (new URL(req.url()).pathname === `/api/payments/${pending}`) checks++; });
  await page.clock.install();
  await page.goto(`/payment/success?payment=${pending}`);
  await expect(page.getByRole("button", { name: "Check status now" })).toBeEnabled();
  for (let attempt = 1; attempt <= 6; attempt++) {
    const response = page.waitForResponse((res) => new URL(res.url()).pathname === `/api/payments/${pending}`);
    await page.clock.runFor(5_100);
    await response;
    await page.waitForTimeout(0);
  }
  await expect(page.getByText("Automatic checks have stopped.", { exact: false })).toBeVisible();
  await page.clock.runFor(60_000);
  expect(checks).toBe(6);
  await setStatus(request, pending, "FAILED");
  await page.getByRole("button", { name: "Check status now" }).click();
  await expect(heading(page, "Payment failed")).toBeVisible();
});

test("leaving checkout cancels only on request, once, and never overrides a paid payment", async ({ page, request }) => {
  await page.goto(`/payment/cancel?payment=${pending}`);
  await expect(heading(page, "Payment not confirmed yet")).toBeVisible();
  expect(await read(request, "cancels")).toHaveLength(0);

  await mode(request, "pay-cancel-outage");
  await page.getByRole("button", { name: "Cancel this payment" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "could not confirm the cancellation" })).toBeVisible();
  await expect(heading(page, "Payment not confirmed yet")).toBeVisible();

  await mode(request, "data");
  await page.getByRole("button", { name: "Cancel this payment" }).dblclick();
  await expect(heading(page, "Payment cancelled")).toBeVisible();
  await expect(page.getByRole("link", { name: "Try again" })).toBeVisible();
  expect(await read(request, "cancels")).toHaveLength(2);

  await setStatus(request, pending, "PENDING");
  await mode(request, "pay-cancel-paid");
  await page.reload();
  await page.getByRole("button", { name: "Cancel this payment" }).click();
  await expect(heading(page, "Payment completed")).toBeVisible();
});

test("payment handlers are authenticated, origin-checked and return status only", async ({ context }) => {
  const get = (target: string) => context.request.get(`/api/payments/${target}`);
  const cancel = (target: string, from = origin) => context.request.post(`/api/payments/${target}/cancel`, { headers: { origin: from } });
  const ok = await get(completed);
  expect(ok.headers()["cache-control"]).toBe("no-store");
  expect((await ok.json()).data).toEqual({ status: "COMPLETED" });
  expect((await get("not-a-uuid")).status()).toBe(400);
  expect((await cancel(pending, "https://untrusted.test")).status()).toBe(403);
  await as(context, "recipient-second");
  expect((await get(completed)).status()).toBe(403);
  expect((await cancel(pending)).status()).toBe(403);
  await context.clearCookies();
  expect((await get(completed)).status()).toBe(401);
  expect((await cancel(pending)).status()).toBe(401);
});
