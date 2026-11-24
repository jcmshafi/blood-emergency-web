import { test, expect } from "@playwright/test";
import { ownedRequestListSchema } from "../../features/requests/owned-contracts";
import { matchingSchema } from "../../features/requests/matching-contract";

test("live matching renders the real authorized distance-filtered response", async ({ page, context, request }) => {
  expect((await context.request.post("/api/auth/demo", { headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" } })).ok()).toBe(true);
  const token = (await context.cookies()).find(cookie => cookie.name === "accessToken")!.value;
  const headers = { authorization: `Bearer ${token}` };
  const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
  const owned = await request.get(`${api}/blood-requests/mine?limit=1`, { headers });
  expect(owned.ok()).toBe(true);
  const rows = ownedRequestListSchema.parse((await owned.json()).data);
  expect(rows.result.length).toBeGreaterThan(0);
  const id = rows.result[0].id;
  for (const distance of ["", "10"]) {
    const query = distance ? `?maxDistanceKm=${distance}` : "";
    const response = await request.get(`${api}/blood-requests/${id}/matching-donors${query}`, { headers });
    expect(response.ok()).toBe(true);
    const data = matchingSchema.parse((await response.json()).data);
    await page.goto(`/recipient/requests/${id}${query}`);
    await expect(page.getByText(`${data.totalMatchingDonors} matching ${data.totalMatchingDonors === 1 ? "donor" : "donors"}`, { exact: true })).toBeVisible();
    if (data.donors.length) {
      await expect(page.getByRole("list", { name: "Matching donors", exact: true }).getByRole("heading")).toHaveText(data.donors.map(donor => donor.name));
    } else await expect(page.getByText("No matching donors", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Maximum distance (km)")).toHaveValue(distance);
    console.log(`Live matching ${distance || "all"} km: ${data.totalMatchingDonors} donors; UI matches API.`);
  }
});
