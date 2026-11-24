import { test, expect } from "@playwright/test";

test("live request cancellation and soft deletion persist", async ({ page, context, request }) => {
  test.skip(process.env.RUN_ACTION_CHECK !== "true", "Creates, cancels and soft-deletes one dedicated test request");
  expect((await context.request.post("/api/auth/demo", { headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" } })).ok()).toBe(true);
  const name = `Software verification actions ${Date.now()}`;
  const created = await context.request.post("/api/blood-requests", { headers: { origin: "http://localhost:3102" }, data: {
    patientName: name, bloodGroup: "O_POSITIVE", unitsNeeded: 1, urgency: "NORMAL",
    hospitalName: "Software test hospital", hospitalAddress: "Test address", latitude: 0, longitude: 0,
    contactNumber: "00000000000", notes: "Software verification only. Not a real emergency.",
  } });
  expect(created.status()).toBe(201);
  const id: string = (await created.json()).data.id;
  console.log(`Action verification request: ${id}`);
  const token = (await context.cookies()).find(cookie => cookie.name === "accessToken")!.value;
  const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
  const headers = { authorization: `Bearer ${token}` };
  await page.goto(`/recipient/requests/${id}`);
  await page.getByRole("button", { name: "Cancel request", exact: true }).click();
  await page.getByRole("button", { name: "Confirm cancel" }).click();
  await expect(page.locator("header").getByText("Cancelled", { exact: true })).toBeVisible();
  const cancelled = await request.get(`${api}/blood-requests/${id}/workspace`, { headers });
  expect((await cancelled.json()).data.status).toBe("CANCELLED");
  await page.getByRole("button", { name: "Delete request", exact: true }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page).toHaveURL(/\/recipient\/requests$/);
  await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
  expect((await request.get(`${api}/blood-requests/${id}/workspace`, { headers })).status()).toBe(404);
  expect((await request.get(`${api}/blood-requests/${id}`)).status()).toBe(404);
  const mine = await request.get(`${api}/blood-requests/mine?searchTerm=${encodeURIComponent(name)}`, { headers });
  expect((await mine.json()).data.meta.total).toBe(0);
  await page.goto(`/recipient/requests/${id}`);
  await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
});
