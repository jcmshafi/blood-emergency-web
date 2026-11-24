import { test, expect } from "@playwright/test";
const path = "/recipient/requests/550e8400-e29b-41d4-a716-446655440000";
test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: "http://localhost:3101" }]);
  await request.get("http://127.0.0.1:13035/__home-mode/data");
});
test.afterEach(async ({ request }) => { await request.get("http://127.0.0.1:13035/__home-mode/data"); });
test("matching distance validates and restores URL, history and safe results", async ({ page }) => {
  await page.goto(path);
  const list = page.getByRole("list", { name: "Matching donors", exact: true });
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await expect(list.getByText("0 km", { exact: true })).toBeVisible();
  await expect(list.getByText("Distance unavailable")).toBeVisible();
  expect(await page.content()).not.toContain("MATCH-PRIVATE-EMAIL");
  await page.getByLabel("Maximum distance (km)").fill("0");
  await page.getByRole("button", { name: "Find donors" }).click();
  await expect(page.getByText("Enter a positive distance in kilometres")).toBeVisible();
  await page.getByLabel("Maximum distance (km)").fill("1");
  await page.getByRole("button", { name: "Find donors" }).click();
  await expect(page).toHaveURL(/maxDistanceKm=1$/);
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await page.reload(); await expect(page.getByLabel("Maximum distance (km)")).toHaveValue("1");
  await page.getByLabel("Maximum distance (km)").fill("10");
  await page.getByRole("button", { name: "Find donors" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await page.goBack(); await expect(page.getByLabel("Maximum distance (km)")).toHaveValue("1");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto(`${path}?maxDistanceKm=Infinity`);
  await expect(page.getByText(/Invalid distance filter/)).toBeVisible();
  await expect(list).toHaveCount(0);
  await page.getByRole("button", { name: "Clear distance" }).click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(list.getByRole("listitem")).toHaveCount(3);
});
test("matching handles empty, isolated error and authorization denial", async ({ page, context, request }) => {
  const mode = (value: string) => request.get(`http://127.0.0.1:13035/__home-mode/${value}`);
  await mode("matching-empty"); await page.goto(`${path}?maxDistanceKm=2`);
  await expect(page.getByText("No matching donors", { exact: true })).toBeVisible();
  await mode("matching-error"); await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Owner detail patient");
  await expect(page.getByRole("button", { name: "Retry donor matching" })).toBeVisible();
  await mode("data"); await page.getByRole("button", { name: "Retry donor matching" }).click();
  await expect(page).toHaveURL(/maxDistanceKm=2$/);
  await expect(page.getByRole("list", { name: "Matching donors", exact: true }).getByRole("listitem")).toHaveCount(1);
  await mode("matching-denied"); await page.reload();
  await expect(page.getByText("Donor matching is unavailable for this account or request.")).toBeVisible();
  await expect(page.getByText("MATCH-CONTACT", { exact: true })).toHaveCount(0);
  await context.addCookies([{ name: "accessToken", value: "recipient-second", url: "http://localhost:3101" }]);
  await page.reload(); await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
  expect(await page.content()).not.toContain("MATCH-CONTACT");
});
