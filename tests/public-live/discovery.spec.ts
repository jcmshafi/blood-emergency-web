import { test, expect } from "@playwright/test";
import { publicRequestListSchema, publicRequestSchema } from "../../features/requests/contracts";

const api = process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1";
const publicFields = ["id", "patientName", "bloodGroup", "unitsNeeded", "unitsFulfilled", "hospitalName", "hospitalAddress", "urgency", "status", "createdAt", "updatedAt"].sort();

for (const width of [360, 768, 1440]) {
  test(`live discovery: five routes, filters and keyboard flows at ${width}px`, async ({ page, request }) => {
    const response = await request.get(`${api}/blood-requests?limit=5&sortBy=createdAt&sortOrder=desc`);
    expect(response.ok()).toBe(true);
    const body = await response.json();
    const list = publicRequestListSchema.parse(body.data);
    expect(list.result.length, "Requires at least one existing request; this test never seeds or mutates data").toBeGreaterThan(0);
    for (const row of body.data.result) expect(Object.keys(row).sort()).toEqual(publicFields);
    const selected = list.result[0];
    const detailResponse = await request.get(`${api}/blood-requests/${selected.id}`);
    expect(detailResponse.ok()).toBe(true);
    const detailBody = await detailResponse.json();
    expect(Object.keys(detailBody.data).sort()).toEqual(publicFields);
    const detail = publicRequestSchema.parse(detailBody.data);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) errors.push(message.text());
    });
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/about", "/how-it-works", "/requests", `/requests/${selected.id}`]) {
      await page.goto(path);
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("contentinfo")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const skip = page.getByRole("link", { name: "Skip to content" });
      await skip.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("#main-content")).toBeFocused();
      if (width === 360) {
        const menu = page.getByRole("button", { name: "Open main navigation" });
        await menu.focus();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(menu).toBeFocused();
      }
    }
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(detail.patientName);
    await expect(page.getByText(detail.hospitalName, { exact: true })).toBeVisible();
    const params = new URLSearchParams({ bloodGroup: selected.bloodGroup, status: selected.status, sortBy: "unitsNeeded", sortOrder: "asc", limit: "5" });
    const filteredResponse = await request.get(`${api}/blood-requests?${params}`);
    expect(filteredResponse.ok()).toBe(true);
    const filtered = publicRequestListSchema.parse((await filteredResponse.json()).data);
    await page.goto(`/requests?${params}`);
    await expect(page.getByRole("article")).toHaveCount(filtered.result.length);
    await expect(page.getByRole("article").getByRole("heading")).toHaveText(filtered.result.map(row => row.patientName));
    await page.reload();
    await expect(page.getByLabel("Blood group", { exact: true })).toHaveValue(selected.bloodGroup);
    await expect(page.getByLabel("Status", { exact: true })).toHaveValue(selected.status);
    await expect(page.getByLabel("Sort by", { exact: true })).toHaveValue("unitsNeeded");
    await page.getByRole("article").first().getByRole("link", { name: "View request details" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/requests/${filtered.result[0].id}`);
    await page.goBack();
    await expect(page.getByLabel("Blood group", { exact: true })).toHaveValue(selected.bloodGroup);
    expect(errors).toEqual([]);
  });
}
