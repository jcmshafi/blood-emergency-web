import { test, expect } from "@playwright/test";

const origin = "http://localhost:3101";
const workspaces = [
  { role: "Admin", token: "admin-access", path: "/admin" },
  { role: "Donor", token: "donor-access", path: "/donor" },
  { role: "Recipient", token: "recipient-access", path: "/recipient" },
];

for (const { role, token, path } of workspaces) {
  for (const width of [360, 1280]) {
    test(`${role} can log out at ${width}px and reaches the demo logins`, async ({ page, context }) => {
      await page.setViewportSize({ width, height: 800 });
      await context.addCookies([
        { name: "accessToken", value: token, url: origin },
        { name: "refreshToken", value: "fixture-refresh", url: origin },
      ]);
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

      let logouts = 0;
      page.on("request", (request) => {
        if (new URL(request.url()).pathname === "/api/auth/logout") logouts++;
      });
      await page.getByRole("button", { name: "Log out" }).dblclick();

      await expect(page).toHaveURL(`${origin}/login?returnTo=%2F`);
      for (const { role: demo } of workspaces)
        await expect(page.getByRole("button", { name: `${demo} demo login` })).toBeEnabled();
      expect(logouts).toBe(1);
      expect((await context.cookies()).map((cookie) => cookie.name)).not.toContain("accessToken");
      expect((await context.cookies()).map((cookie) => cookie.name)).not.toContain("refreshToken");

      // The old workspace stays closed, both through Back and by address.
      await page.goBack();
      await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?returnTo=/);
    });
  }
}
