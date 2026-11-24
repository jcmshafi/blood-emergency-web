import { test, expect } from "@playwright/test";
import { ownedRequestListSchema, ownedRequestSchema } from "../../features/requests/owned-contracts";

test("live owner detail agrees with the protected workspace endpoint", async ({ page, context, request }) => {
  const login = await context.request.post("/api/auth/demo", {
    headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" },
  });
  expect(login.ok()).toBe(true);
  const token = (await context.cookies()).find(cookie => cookie.name === "accessToken")?.value;
  expect(Boolean(token)).toBe(true);
  const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
  const headers = { authorization: `Bearer ${token}` };
  const list = await request.get(`${api}/blood-requests/mine?limit=1`, { headers });
  expect(list.ok()).toBe(true);
  const owned = ownedRequestListSchema.parse((await list.json()).data);
  expect(owned.result.length, "A real owned request is required for this read-only check").toBeGreaterThan(0);
  const id = owned.result[0].id;
  const response = await request.get(`${api}/blood-requests/${id}/workspace`, { headers });
  expect(response.ok()).toBe(true);
  const data = ownedRequestSchema.parse((await response.json()).data);
  await page.goto(`/recipient/requests/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(data.patientName);
  for (const [label, value] of [["Request contact", data.contactNumber], ["Latitude", String(data.latitude)], ["Longitude", String(data.longitude)], ["Capacity filled", `${data.unitsFulfilled} of ${data.unitsNeeded} units`]] as const) {
    await expect(page.locator("dt", { hasText: new RegExp(`^${label}$`) }).locator("+ dd")).toHaveText(value);
  }
  if (!data.assignments.length) await expect(page.getByText("No donor assignments yet", { exact: true })).toBeVisible();
  else await expect(page.locator('section[aria-labelledby="donor-assignments"]').getByRole("heading", { level: 3 })).toHaveText(data.assignments.map(row => row.donor.name));
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await context.clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe(`/recipient/requests/${id}`);
});
