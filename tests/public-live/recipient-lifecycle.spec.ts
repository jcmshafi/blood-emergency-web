import { test, expect } from "@playwright/test";
import { fillPatient, fillHospital } from "../fixtures/create-request-helper";
import { ownedRequestSchema } from "../../features/requests/owned-contracts";
import { matchingSchema } from "../../features/requests/matching-contract";

test("live recipient lifecycle creates, edits, matches and completes with ownership isolation", async ({ page, context, request, browser }) => {
  test.skip(process.env.RUN_RECIPIENT_LIFECYCLE !== "true", "Creates dedicated donor/recipient accounts and one labelled request");
  test.setTimeout(120_000);
  const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
  const stamp = Date.now();
  const donorName = `Lifecycle software donor ${stamp}`;
  async function register(role: "DONOR" | "RECIPIENT", name: string) {
    const response = await request.post(`${api}/auth/register`, { data: {
      name, role, email: `lifecycle-${role.toLowerCase()}-${stamp}@example.test`, password: `Test-${crypto.randomUUID()}`,
      ...(role === "DONOR" ? { bloodGroup: "O_POSITIVE", phone: "00000000000", latitude: 23.81, longitude: 90.41 } : {}),
    } });
    expect(response.ok()).toBe(true);
    return (await response.json()).data as { accessToken: string; user: { id: string } };
  }
  const donor = await register("DONOR", donorName);
  const outsider = await register("RECIPIENT", `Lifecycle unrelated recipient ${stamp}`);
  const donorHeaders = { authorization: `Bearer ${donor.accessToken}`, cookie: "" };
  expect((await request.patch(`${api}/users/donor-profile`, { headers: donorHeaders, data: { isAvailable: true } })).ok()).toBe(true);
  expect((await context.request.post("/api/auth/demo", { headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" } })).ok()).toBe(true);
  const ownerToken = (await context.cookies()).find(cookie => cookie.name === "accessToken")!.value;
  const ownerHeaders = { authorization: `Bearer ${ownerToken}`, cookie: "" };
  const name = `Software verification lifecycle ${stamp}`;
  await page.goto("/recipient/requests/new");
  await fillPatient(page, name); await fillHospital(page);
  await page.getByRole("button", { name: "Create request", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Request created", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "View my request", exact: true }).click();
  await expect(page).toHaveURL(/\/recipient\/requests\/[0-9a-f-]{36}$/);
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  console.log(`Recipient lifecycle verification request: ${id}`);
  const read = async () => {
    const response = await request.get(`${api}/blood-requests/${id}/workspace`, { headers: ownerHeaders });
    expect(response.ok()).toBe(true);
    return ownedRequestSchema.parse((await response.json()).data);
  };
  expect((await read()).unitsNeeded).toBe(2);
  await page.getByRole("link", { name: "Edit request", exact: true }).click();
  await page.getByLabel("Units needed").fill("1");
  await page.getByLabel("Patient name").fill(`${name} edited`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${name} edited`);
  expect((await read()).unitsNeeded).toBe(1);
  await page.getByLabel("Maximum distance (km)").fill("1");
  await page.getByRole("button", { name: "Find donors" }).click();
  await expect(page).toHaveURL(/maxDistanceKm=1$/);
  const matches = await request.get(`${api}/blood-requests/${id}/matching-donors?maxDistanceKm=1`, { headers: ownerHeaders });
  expect(matches.ok()).toBe(true);
  const matching = matchingSchema.parse((await matches.json()).data);
  expect(matching.donors.some(row => row.donorUserId === donor.user.id)).toBe(true);
  await expect(page.getByRole("list", { name: "Matching donors", exact: true }).getByRole("heading", { name: donorName })).toBeVisible();
  // The authorized call above warms the cache before unrelated-recipient checks.
  const stranger = await browser.newContext({ baseURL: "http://localhost:3102" });
  try {
    await stranger.addCookies([{ name: "accessToken", value: outsider.accessToken, url: "http://localhost:3102" }]);
    const deniedPage = await stranger.newPage();
    await deniedPage.goto(`/recipient/requests/${id}?maxDistanceKm=1`);
    await expect(deniedPage.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
    expect(await deniedPage.content()).not.toContain(donorName);
    expect((await request.get(`${api}/blood-requests/${id}/matching-donors?maxDistanceKm=1`, { headers: { authorization: `Bearer ${outsider.accessToken}`, cookie: "" } })).status()).toBe(404);
    expect((await stranger.request.patch(`/api/blood-requests/${id}`, { headers: { origin: "http://localhost:3102" }, data: { patientName: "Unauthorized edit" } })).status()).toBe(403);
    const accepted = await request.post(`${api}/blood-requests/${id}/accept`, { headers: donorHeaders, data: { notes: "Software lifecycle verification" } });
    expect(accepted.ok()).toBe(true);
    const active = await read();
    expect(active.status).toBe("FULFILLED"); expect(active.unitsFulfilled).toBe(1);
    expect(active.assignments[0].status).toBe("ASSIGNED");
    const assignmentId = active.assignments[0].id;
    expect((await stranger.request.patch(`/api/blood-requests/${id}/assignments/${assignmentId}`, { headers: { origin: "http://localhost:3102" }, data: { status: "COMPLETED" } })).status()).toBe(404);
    await page.reload();
    await expect(page.locator("dt", { hasText: /^Completed donations$/ }).locator("+ dd")).toHaveText("0");
    await page.getByRole("button", { name: "Complete donation", exact: true }).click();
    await page.getByLabel("Notes (optional)").fill("Software lifecycle complete");
    await page.getByRole("button", { name: "Confirm completion" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Complete donation", exact: true })).toHaveCount(0);
    await expect(page.locator("dt", { hasText: /^Completed donations$/ }).locator("+ dd")).toHaveText("1");
    expect((await read()).assignments[0].status).toBe("COMPLETED");
    expect((await context.request.patch(`/api/blood-requests/${id}/assignments/${assignmentId}`, { headers: { origin: "http://localhost:3102" }, data: { status: "COMPLETED" } })).status()).toBe(409);
    const history = await request.get(`${api}/donations/my-history`, { headers: donorHeaders });
    const summary = (await history.json()).data.summary;
    expect(summary.totalCompleted).toBe(1); expect(summary.isEligibleNow).toBe(false); expect(summary.isAvailable).toBe(false);
    await page.getByRole("link", { name: "Back to My requests" }).click();
    await expect(page.getByRole("heading", { name: `${name} edited`, exact: true })).toBeVisible();
  } finally { await stranger.close(); }
});
