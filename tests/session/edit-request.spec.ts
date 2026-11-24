import { test, expect } from "@playwright/test";
const id = "550e8400-e29b-41d4-a716-446655440000";
const path = `/recipient/requests/${id}`;
const api = `/api/blood-requests/${id}`;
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
test("owner edit validates, retains rejected values and refreshes detail and list after one patch", async ({ page, request }) => {
  await page.goto(path); await page.getByRole("link", { name: "Edit request", exact: true }).click();
  await expect(page.getByLabel("Patient name")).toHaveValue("Owner detail patient");
  await expect(page.getByLabel("Latitude")).toHaveValue("0");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("No changes to save.")).toBeVisible();
  await page.getByLabel("Units needed").fill("0");
  await page.getByLabel("Longitude").fill("181");
  await page.getByLabel("Contact number").fill("123");
  await page.getByRole("button", { name: "Save changes" }).click();
  for (const label of ["Units needed", "Longitude", "Contact number"]) await expect(page.getByLabel(label)).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Units needed").fill("2");
  await page.getByLabel("Longitude").fill("90.41");
  await page.getByLabel("Contact number").fill("00000000000");
  await page.getByLabel("Patient name").fill("Edited test patient");
  await page.getByLabel("Notes", { exact: true }).fill("");
  await request.get("http://127.0.0.1:13035/__home-mode/edit-field");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Check this contact number")).toBeVisible();
  await expect(page.getByLabel("Patient name")).toHaveValue("Edited test patient");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await request.get("http://127.0.0.1:13035/__home-mode/data");
  let patches = 0;
  page.on("request", req => { if (req.method() === "PATCH") patches++; });
  const response = page.waitForResponse(res => res.request().method() === "PATCH");
  await page.getByRole("button", { name: "Save changes" }).dblclick();
  expect((await response).status()).toBe(200);
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Edited test patient");
  expect(patches).toBe(1);
  await expect(page.getByText("No notes provided.", { exact: true }).first()).toBeVisible();
  const calls = await (await request.get("http://127.0.0.1:13035/__calls")).json();
  expect(calls.filter((call: { method: string }) => call.method === "PATCH").at(-1).body).toEqual({ patientName: "Edited test patient", contactNumber: "00000000000", notes: "" });
  await page.getByRole("link", { name: "Back to My requests" }).click();
  await expect(page.getByRole("heading", { name: "Edited test patient", exact: true })).toBeVisible();
  await page.goto(`${path}/edit`);
  await expect(page.getByLabel("Patient name")).toHaveValue("Edited test patient");
});

test("owner edit protects page and mutation and handles uncertain saves", async ({ page, context, request }) => {
  const valid = await context.request.patch(api, { headers, data: { patientName: "Owner detail patient" } });
  expect(valid.status()).toBe(200);
  expect(Object.keys((await valid.json()).data)).toEqual(["id"]);
  for (const data of [{ requesterId: "other" }, { status: "CANCELLED" }, {}, { unitsNeeded: 0 }]) {
    expect((await context.request.patch(api, { headers, data })).status()).toBe(400);
  }
  expect((await context.request.patch(api, { headers: { origin: "https://untrusted.test" }, data: { patientName: "Changed" } })).status()).toBe(403);
  await context.addCookies([{ name: "accessToken", value: "recipient-second", url: "http://localhost:3101" }]);
  await page.goto(`${path}/edit`);
  await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
  await expect(page.getByLabel("Patient name")).toHaveCount(0);
  expect((await context.request.patch(api, { headers, data: { patientName: "Changed" } })).status()).toBe(403);
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: "http://localhost:3101" }]);
  expect((await context.request.patch(api, { headers, data: { patientName: "Changed" } })).status()).toBe(403);
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: "http://localhost:3101" }]);
  await page.goto(`${path}/edit`); await page.getByLabel("Patient name").fill("Unsure change");
  await request.get("http://127.0.0.1:13035/__home-mode/error");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/We could not confirm whether/)).toBeVisible();
  await expect(page.getByLabel("Patient name")).toHaveValue("Unsure change");
  await expect(page.getByRole("button", { name: "Save changes" })).toBeDisabled();
  await request.get("http://127.0.0.1:13035/__home-mode/data");
  await page.getByRole("link", { name: "Check current request" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Owner detail patient");
  await context.clearCookies(); await page.goto(`${path}/edit`);
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe(`${path}/edit`);
});
