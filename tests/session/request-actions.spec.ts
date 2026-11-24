import { test, expect } from "@playwright/test";
const id = "550e8400-e29b-41d4-a716-446655440000";
const path = `/recipient/requests/${id}`;
const headers = { origin: "http://localhost:3101" };
test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: "http://localhost:3101" }]);
  await request.get("http://127.0.0.1:13035/__edit-reset");
  await request.get("http://127.0.0.1:13035/__home-mode/data");
});
test.afterEach(async ({ request }) => {
  await request.get("http://127.0.0.1:13035/__edit-reset");
  await request.get("http://127.0.0.1:13035/__home-mode/data");
});
test("request actions require confirmation, cancel once and delete with fresh navigation", async ({ page, context }) => {
  await page.goto(path);
  const cancel = page.getByRole("button", { name: "Cancel request", exact: true });
  await cancel.click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect(page.getByRole("button", { name: "Keep request" })).toBeFocused();
  await page.keyboard.press("Escape"); await expect(cancel).toBeFocused();
  await cancel.click();
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  let writes = 0; page.on("request", req => { if (["POST", "DELETE"].includes(req.method())) writes++; });
  await page.getByRole("button", { name: "Confirm cancel" }).dblclick();
  await expect(cancel).toHaveCount(0);
  await expect(page.locator("header").getByText("Cancelled", { exact: true })).toBeVisible();
  expect(writes).toBe(1);
  expect((await context.request.post(`/api/blood-requests/${id}/cancel`, { headers, data: { confirm: "cancel" } })).status()).toBe(409);
  await page.getByRole("button", { name: "Delete request", exact: true }).click();
  await page.getByRole("button", { name: "Keep request" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Delete request", exact: true }).click();
  await page.getByRole("button", { name: "Confirm delete" }).dblclick();
  await expect(page).toHaveURL(/\/recipient\/requests$/);
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
});
test("request actions enforce boundaries and preserve failed state", async ({ page, context, request }) => {
  const api = `/api/blood-requests/${id}`;
  expect((await context.request.delete(api, { headers, data: {} })).status()).toBe(400);
  expect((await context.request.post(`${api}/cancel`, { headers, data: { confirm: "cancel", status: "OPEN" } })).status()).toBe(400);
  expect((await context.request.delete(api, { headers: { origin: "https://untrusted.test" }, data: { confirm: "delete" } })).status()).toBe(403);
  await context.addCookies([{ name: "accessToken", value: "recipient-second", url: "http://localhost:3101" }]);
  expect((await context.request.delete(api, { headers, data: { confirm: "delete" } })).status()).toBe(404);
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: "http://localhost:3101" }]);
  expect((await context.request.post(`${api}/cancel`, { headers, data: { confirm: "cancel" } })).status()).toBe(403);
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: "http://localhost:3101" }]);
  await page.goto(path); await page.getByRole("button", { name: "Delete request", exact: true }).click();
  await request.get("http://127.0.0.1:13035/__home-mode/action-denied");
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByRole("alert")).toHaveText("Update rejected");
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await request.get("http://127.0.0.1:13035/__home-mode/error");
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByRole("alert")).toContainText("We could not confirm");
  await expect(page.getByRole("button", { name: "Confirm delete" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Check My requests" })).toBeVisible();
});
