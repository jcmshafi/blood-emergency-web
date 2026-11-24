import { test, expect } from "@playwright/test";
import { ownedRequestSchema } from "../../features/requests/owned-contracts";

test("live owner edit persists and refreshes detail and list", async ({ page, context, request }) => {
  const id = process.env.EDIT_TEST_REQUEST_ID;
  test.skip(!id, "Opt in with a dedicated software verification request ID");
  const login = await context.request.post("/api/auth/demo", { headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" } });
  expect(login.ok()).toBe(true);
  const token = (await context.cookies()).find(cookie => cookie.name === "accessToken")!.value;
  const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
  const read = async () => {
    const response = await request.get(`${api}/blood-requests/${id}/workspace`, { headers: { authorization: `Bearer ${token}` } });
    expect(response.ok()).toBe(true);
    return ownedRequestSchema.parse((await response.json()).data);
  };
  const original = await read();
  expect(original.patientName.startsWith("Software verification ")).toBe(true);
  expect(original.assignments).toHaveLength(0);
  const name = `Software verification edit ${Date.now()}`;
  try {
    await page.goto(`/recipient/requests/${id}/edit`);
    await expect(page.getByLabel("Patient name")).toHaveValue(original.patientName);
    await page.getByLabel("Patient name").fill(name);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(new RegExp(`/recipient/requests/${id}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    expect((await read()).patientName).toBe(name);
    await page.getByRole("link", { name: "Back to My requests" }).click();
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    await page.goto(`/recipient/requests/${id}/edit`);
    await expect(page.getByLabel("Patient name")).toHaveValue(name);
  } finally {
    const restored = await context.request.patch(`/api/blood-requests/${id}`, {
      headers: { origin: "http://localhost:3102" }, data: { patientName: original.patientName },
    });
    expect(restored.ok(), "Restore the verification record's original patient label").toBe(true);
    expect((await read()).patientName).toBe(original.patientName);
  }
});
