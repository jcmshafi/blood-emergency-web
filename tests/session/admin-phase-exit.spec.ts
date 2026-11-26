import { test, expect, type Page } from "@playwright/test";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const id = "550e8400-e29b-41d4-a716-446655440000";

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: origin }]);
  await request.get(`${fixture}/__edit-reset`);
  await request.get(`${fixture}/__home-mode/data`);
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await request.get(`${fixture}/__home-mode/data`);
});

const insideDialog = (page: Page) =>
  page.evaluate(() => Boolean(document.activeElement?.closest('[role="alertdialog"]')));

test("all four admin routes are reachable from the sidebar and render at every width", async ({ page }) => {
  await page.goto("/admin");
  const nav = page.getByRole("navigation", { name: "Admin navigation" });
  for (const [label, path, heading] of [
    ["Users", "/admin/users", "Users"],
    ["Blood requests", "/admin/requests", "Blood requests"],
    ["Audit logs", "/admin/audit-logs", "Audit logs"],
    ["Overview", "/admin", "Welcome, Fixture"],
  ] as const) {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(nav.getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "page");
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} ${width}`).toBe(true);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  }
});

test("confirmations are keyboard operable: open, trap focus, escape and return focus", async ({ page }) => {
  const cases = [
    { path: "/admin/users?searchTerm=dana", trigger: "Block Dana Donor" },
    { path: `/admin/requests/${id}`, trigger: "Delete request" },
    { path: `/admin/requests/${id}`, trigger: "Cancel request" },
  ];
  for (const { path, trigger } of cases) {
    await page.goto(path);
    const button = page.getByRole("button", { name: trigger, exact: true });
    await button.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("alertdialog");
    await expect(dialog, trigger).toBeVisible();
    expect(await insideDialog(page), `${trigger}: focus enters the dialog`).toBe(true);
    for (let step = 0; step < 8; step++) {
      await page.keyboard.press("Tab");
      expect(await insideDialog(page), `${trigger}: focus stays trapped`).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog, trigger).toHaveCount(0);
    await expect(button, `${trigger}: focus returns to the trigger`).toBeFocused();
  }
});

test("admin overview tables are keyboard reachable alternatives to the charts", async ({ page }) => {
  await page.goto("/admin");
  for (const name of ["Requests by blood group", "Requests by urgency"]) {
    const region = page.getByRole("region", { name: new RegExp(`^${name} table`) });
    await region.focus();
    await expect(region).toBeFocused();
    await expect(page.getByRole("table", { name })).toBeVisible();
  }
});
