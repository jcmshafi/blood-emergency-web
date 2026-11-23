import { test, expect } from "@playwright/test";
import { fillPatient, fillHospital } from "../fixtures/create-request-helper";

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: "http://localhost:3101" }]);
  await request.get("http://127.0.0.1:13035/__home-mode/data");
});
test.afterEach(async ({ request }) => { await request.get("http://127.0.0.1:13035/__home-mode/data"); });

test("creation wizard validates steps, retains values, maps field errors and submits once", async ({ page, request }) => {
  await page.goto("/recipient/requests/new");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText("Patient name must be at least 2 characters")).toBeVisible();
  await page.getByLabel("Units needed").fill("0");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText("At least 1 unit is required")).toBeVisible();
  await fillPatient(page);
  await fillHospital(page);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("Hospital name")).toHaveValue("Integration test hospital");
  await page.getByLabel("Latitude").fill("91");
  await page.getByLabel("Contact number").fill("123");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByLabel("Latitude")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Contact number must have at least 6 characters")).toBeVisible();
  await page.getByLabel("Latitude").fill("23.81");
  await page.getByLabel("Contact number").fill("00000000000");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await request.get("http://127.0.0.1:13035/__home-mode/create-field");
  await page.getByRole("button", { name: "Create request", exact: true }).click();
  await expect(page.getByText("Check this contact number")).toBeVisible();
  await expect(page.getByLabel("Contact number")).toHaveValue("00000000000");
  await request.get("http://127.0.0.1:13035/__home-mode/data");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  let posts = 0;
  page.on("request", req => { if (req.method() === "POST" && new URL(req.url()).pathname === "/api/blood-requests") posts++; });
  await page.getByRole("button", { name: "Create request", exact: true }).dblclick();
  await expect(page.getByRole("heading", { name: "Request created", exact: true })).toBeVisible();
  expect(posts).toBe(1);
  expect(await page.content()).not.toContain("never-expose");
});

test("creation boundary denies bad origins, roles and payloads; uncertain submission cannot repeat", async ({ page, context, request }) => {
  const before = await (await request.get("http://127.0.0.1:13035/__calls")).json();
  const badOrigin = await context.request.post("/api/blood-requests", { headers: { origin: "https://untrusted.test" }, data: {} });
  expect(badOrigin.status()).toBe(403);
  const invalid = await context.request.post("/api/blood-requests", { headers: { origin: "http://localhost:3101" }, data: { requesterId: "other" } });
  expect(invalid.status()).toBe(400);
  const after = await (await request.get("http://127.0.0.1:13035/__calls")).json();
  expect(after.filter((r: { path: string }) => r.path === "/api/v1/blood-requests").length).toBe(before.filter((r: { path: string }) => r.path === "/api/v1/blood-requests").length);
  await page.goto("/recipient/requests/new"); await fillPatient(page); await fillHospital(page);
  await request.get("http://127.0.0.1:13035/__home-mode/error");
  await page.getByRole("button", { name: "Create request", exact: true }).click();
  await expect(page.getByText(/We could not confirm the result/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Create request", exact: true })).toBeDisabled();
  await context.clearCookies();
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: "http://localhost:3101" }]);
  expect((await context.request.post("/api/blood-requests", { headers: { origin: "http://localhost:3101" }, data: {} })).status()).toBe(403);
});
