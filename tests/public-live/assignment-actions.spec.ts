import { test, expect } from "@playwright/test";
test("live owner assignment actions persist cancellation and completion", async ({ page, context, request }) => {
  test.skip(process.env.RUN_ASSIGNMENT_CHECK !== "true", "Creates a dedicated test donor and two requests with terminal assignments");
  const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
  expect((await context.request.post("/api/auth/demo", { headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" } })).ok()).toBe(true);
  const owner = (await context.cookies()).find(cookie => cookie.name === "accessToken")!.value;
  const stamp = Date.now();
  const registration = await request.post(`${api}/auth/register`, { data: { name: "Software verification donor", email: `assignment-${stamp}@example.test`, password: `Test-${crypto.randomUUID()}`, role: "DONOR", bloodGroup: "O_POSITIVE", phone: "00000000000", latitude: 0, longitude: 0 } });
  expect(registration.ok()).toBe(true);
  const donor = (await registration.json()).data.accessToken;
  const donorHeaders = { authorization: `Bearer ${donor}`, cookie: "" };
  expect((await request.patch(`${api}/users/donor-profile`, { headers: donorHeaders, data: { isAvailable: true } })).ok()).toBe(true);
  for (const status of ["CANCELLED", "COMPLETED"] as const) {
    const created = await context.request.post("/api/blood-requests", { headers: { origin: "http://localhost:3102" }, data: {
      patientName: `Software verification assignment ${status} ${stamp}`, bloodGroup: "O_POSITIVE", unitsNeeded: 1, urgency: "NORMAL",
      hospitalName: "Software test hospital", hospitalAddress: "Test address", latitude: 0, longitude: 0, contactNumber: "00000000000", notes: "Software test only; not an emergency.",
    } });
    expect(created.status()).toBe(201);
    const id = (await created.json()).data.id;
    console.log(`Assignment verification request ${status}: ${id}`);
    const accepted = await request.post(`${api}/blood-requests/${id}/accept`, { headers: donorHeaders, data: { notes: "Software verification assignment" } });
    expect(accepted.ok()).toBe(true);
    await page.goto(`/recipient/requests/${id}?maxDistanceKm=10`);
    await page.getByRole("button", { name: status === "COMPLETED" ? "Complete donation" : "Cancel assignment", exact: true }).click();
    await page.getByLabel("Notes (optional)").fill("Software verification outcome");
    await page.getByRole("button", { name: status === "COMPLETED" ? "Confirm completion" : "Confirm cancellation" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Complete donation", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Cancel assignment", exact: true })).toHaveCount(0);
    const workspace = await request.get(`${api}/blood-requests/${id}/workspace`, { headers: { authorization: `Bearer ${owner}`, cookie: "" } });
    const data = (await workspace.json()).data;
    expect(data.assignments[0].status).toBe(status);
    expect(data.assignments[0].notes).toBe("Software verification outcome");
    expect(data.unitsFulfilled).toBe(status === "CANCELLED" ? 0 : 1);
    expect(data.status).toBe(status === "CANCELLED" ? "OPEN" : "FULFILLED");
  }
  const history = await request.get(`${api}/donations/my-history`, { headers: donorHeaders });
  const summary = (await history.json()).data.summary;
  expect(summary.totalCompleted).toBe(1); expect(summary.totalCancelled).toBe(1);
  expect(summary.isAvailable).toBe(false); expect(summary.isEligibleNow).toBe(false);
  expect(summary.daysUntilEligible).toBeGreaterThan(0);
});
