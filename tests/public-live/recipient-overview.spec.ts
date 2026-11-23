import { test, expect } from "@playwright/test";
import { ownedRequestListSchema } from "../../features/requests/owned-contracts";

test("live recipient overview matches authenticated owner summary", async ({ page, context, request }) => {
  const login = await context.request.post("/api/auth/demo", {
    headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" },
  });
  expect(login.ok()).toBe(true);
  const access = (await context.cookies()).find(cookie => cookie.name === "accessToken");
  expect(Boolean(access)).toBe(true);
  const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
  const response = await request.get(`${api}/blood-requests/mine?limit=3&page=1&sortBy=createdAt&sortOrder=desc`, {
    headers: { authorization: `Bearer ${access!.value}` },
  });
  expect(response.ok()).toBe(true);
  const data = ownedRequestListSchema.parse((await response.json()).data);
  await page.goto("/recipient");
  for (const [label, key] of [["Total requests", "total"], ["Open", "open"], ["Matched", "matched"], ["Fulfilled", "fulfilled"], ["Cancelled", "cancelled"]] as const) {
    const card = page.locator("dl").filter({ has: page.locator("dt", { hasText: new RegExp(`^${label}$`) }) });
    await expect(card.locator("dd").first()).toHaveText(String(data.summary[key]));
  }
  await expect(page.getByRole("article")).toHaveCount(data.result.length);
  if (data.result.length) await expect(page.getByRole("article").getByRole("heading")).toHaveText(data.result.map(row => row.patientName));
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("live owned request list matches filtered pages and global summary", async ({ page, context, request }) => {
  const login = await context.request.post("/api/auth/demo", {
    headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" },
  });
  expect(login.ok()).toBe(true);
  const access = (await context.cookies()).find(cookie => cookie.name === "accessToken");
  expect(Boolean(access)).toBe(true);
  const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
  for (const query of ["limit=5&sortBy=unitsNeeded&sortOrder=asc", "status=OPEN&limit=5&sortBy=unitsNeeded&sortOrder=asc"]) {
    const response = await request.get(`${api}/blood-requests/mine?${query}`, { headers: { authorization: `Bearer ${access!.value}` } });
    expect(response.ok()).toBe(true);
    const data = ownedRequestListSchema.parse((await response.json()).data);
    await page.goto(`/recipient/requests?${query}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("My requests");
    await expect(page.locator("dl").filter({ hasText: "Total requests" }).locator("dd").first()).toHaveText(String(data.summary.total));
    await expect(page.getByRole("article")).toHaveCount(data.result.length);
    if (data.result.length) await expect(page.getByRole("article").getByRole("heading")).toHaveText(data.result.map(row => row.patientName));
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});
