import { test, expect } from "@playwright/test";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "donor-access", url: origin }]);
  await request.get(`${fixture}/__edit-reset`);
  await request.get(`${fixture}/__home-mode/data`);
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await request.get(`${fixture}/__home-mode/data`);
});

const patches = async (request: import("@playwright/test").APIRequestContext) =>
  (await (await request.get(`${fixture}/__donor-patches`)).json()) as Record<string, unknown>[];

test("availability toggles optimistically, persists after reload and rolls back on rejection", async ({ page, request }) => {
  await page.goto("/donor");
  await page.getByRole("navigation", { name: "Donor navigation" }).getByRole("link", { name: "Profile & availability" }).click();
  await expect(page).toHaveURL(/\/donor\/profile$/);
  await expect(page).toHaveTitle("Donor profile | Blood Emergency");
  const toggle = page.getByRole("switch", { name: "Available to donate" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  // Optimistic: the new value shows while the (slow) request is still pending.
  await toggle.click();
  await expect(page.getByRole("switch", { name: "Not available" })).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("switch")).toBeDisabled();
  await expect(page.getByText("Saving...")).toBeVisible();
  await expect(page.getByRole("switch")).toBeEnabled();
  expect(await patches(request)).toEqual([{ isAvailable: false }]);
  await page.reload();
  await expect(page.getByRole("switch", { name: "Not available" })).toHaveAttribute("aria-checked", "false");

  // Rejected (4xx): optimistic value is rolled back and the reason is shown.
  await request.get(`${fixture}/__home-mode/donor-profile-denied`);
  await page.getByRole("switch").click();
  await expect(page.getByRole("switch")).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("p[role=alert]")).toHaveText("Access denied");
  await expect(page.getByRole("switch", { name: "Not available" })).toHaveAttribute("aria-checked", "false");

  // Uncertain failure (5xx): also restored, with an honest message.
  await request.get(`${fixture}/__home-mode/donor-profile-error`);
  await page.getByRole("switch").click();
  await expect(page.locator("p[role=alert]")).toContainText("could not confirm that change");
  await expect(page.getByRole("switch")).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await expect(page.getByRole("switch")).toHaveAttribute("aria-checked", "false");
});

test("profile form validates, sends only changes, persists and handles failures", async ({ page, request }) => {
  await page.goto("/donor/profile");
  await expect(page.getByRole("heading", { level: 1, name: "Profile & availability" })).toBeVisible();
  await expect(page.getByLabel("Blood group")).toHaveValue("O_POSITIVE");
  await expect(page.getByLabel("Phone number")).toHaveValue("01711111111");
  await expect(page.getByLabel("Address")).toHaveValue("Dhanmondi, Dhaka");
  await expect(page.getByLabel("Latitude")).toHaveValue("23.75");
  await expect(page.getByLabel("Longitude")).toHaveValue("90.37");
  await expect(page.getByText("fixture@example.com")).toBeVisible();
  await expect(page.getByLabel(/last donation/i)).toHaveCount(0);

  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("No changes to save.")).toBeVisible();

  await page.getByLabel("Latitude").fill("95");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByLabel("Latitude")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Latitude must be a number from -90 to 90.")).toBeVisible();
  expect(await patches(request)).toEqual([]);

  await page.getByLabel("Latitude").fill("23.75");
  await page.getByLabel("Phone number").fill("01822222222");
  await page.getByLabel("Blood group").selectOption("A_POSITIVE");
  await page.getByRole("button", { name: "Save profile" }).dblclick();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  expect(await patches(request)).toEqual([{ bloodGroup: "A_POSITIVE", phone: "01822222222" }]);
  await page.reload();
  await expect(page.getByLabel("Phone number")).toHaveValue("01822222222");
  await expect(page.getByLabel("Blood group")).toHaveValue("A_POSITIVE");

  // Field error from the backend is mapped, input is kept.
  await request.get(`${fixture}/__home-mode/donor-profile-field`);
  await page.getByLabel("Latitude").fill("10");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Latitude is outside the supported area")).toBeVisible();
  await expect(page.getByLabel("Latitude")).toHaveValue("10");

  // Uncertain save: input kept, saving disabled until reload.
  await request.get(`${fixture}/__home-mode/donor-profile-error`);
  await page.getByLabel("Address").fill("Kept address");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/We could not confirm whether/)).toBeVisible();
  await expect(page.getByLabel("Address")).toHaveValue("Kept address");
  await expect(page.getByRole("button", { name: "Save profile" })).toBeDisabled();
  await request.get(`${fixture}/__home-mode/data`);
  await page.getByRole("link", { name: "Reload saved profile" }).click();
  await expect(page.getByLabel("Address")).toHaveValue("Dhanmondi, Dhaka");
});

test("donor profile route and mutation are protected; empty profile renders", async ({ page, context, request }) => {
  const send = (headers: Record<string, string>, data: unknown) =>
    context.request.patch("/api/donor/profile", { headers, data });
  expect((await send({ origin: "https://untrusted.test" }, { isAvailable: false })).status()).toBe(403);
  expect((await send({ origin }, { lastDonationDate: "2020-01-01" })).status()).toBe(400);
  expect((await send({ origin }, { role: "ADMIN" })).status()).toBe(400);
  expect((await send({ origin }, { latitude: 200 })).status()).toBe(400);
  expect((await send({ origin }, {})).status()).toBe(400);
  expect(await patches(request)).toEqual([]);

  await context.clearCookies();
  expect((await send({ origin }, { isAvailable: false })).status()).toBe(401);
  await page.goto("/donor/profile");
  await expect(page).toHaveURL(/\/login\?/);

  await context.addCookies([{ name: "accessToken", value: "donor-empty", url: origin }]);
  await page.goto("/donor/profile");
  await expect(page.getByLabel("Blood group")).toHaveValue("");
  await expect(page.getByLabel("Latitude")).toHaveValue("");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }

  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: origin }]);
  await page.goto("/donor/profile");
  await expect(page).toHaveURL(/\/recipient$/);
});
