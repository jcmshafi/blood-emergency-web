import { test, expect } from "@playwright/test";
import { build } from "esbuild";
let script: string;
test.beforeAll(async () => {
  const result = await build({
    entryPoints: ["tests/fixtures/session-entry.tsx"],
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  });
  script = result.outputFiles[0].text;
});
for (const mode of [
  "success",
  "expired",
  "still-unauthorized",
  "server-recovery",
  "logout-race",
] as const) {
  test(`session ${mode} has bounded refresh and hides expired private content`, async ({
    page,
  }) => {
    let reads = 0,
      refreshes = 0,
      logouts = 0;
    const order: string[] = [];
    await page.route("http://session.test/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      const user = {
        id: "donor",
        name: "Donor",
        email: "donor@example.com",
        role: "DONOR",
        status: "ACTIVE",
      };
      if (path === "/api/users/me") {
        reads++;
        const ok = refreshes > 0 && mode !== "still-unauthorized";
        return route.fulfill({
          status: ok ? 200 : 401,
          json: ok
            ? { success: true, message: "OK", data: user }
            : { success: false, message: "Expired" },
        });
      }
      if (path === "/api/auth/refresh") {
        refreshes++;
        if (mode === "logout-race")
          await new Promise((resolve) => setTimeout(resolve, 200));
        order.push("refresh");
        return route.fulfill({
          status: mode === "expired" ? 401 : 200,
          json:
            mode === "expired"
              ? { success: false, message: "Expired" }
              : { success: true, message: "OK", data: user },
        });
      }
      if (path === "/api/auth/logout") {
        logouts++;
        order.push("logout");
        return route.fulfill({
          json: { success: true, message: "OK", data: null },
        });
      }
      if (path === "/login" || path === "/donor")
        return route.fulfill({
          contentType: "text/html",
          body: `<h1>${path === "/login" ? "Login destination" : "Recovered server destination"}</h1>`,
        });
      return route.fulfill({
        contentType: "text/html",
        body: `<html><body><div id="root"></div><script>${script.replaceAll("</script", "<\\/script")}</script></body></html>`,
      });
    });
    await page.goto(
      `http://session.test/${mode === "server-recovery" ? "?recovery" : ""}`,
    );
    if (mode === "server-recovery") {
      await expect(page.getByRole("heading")).toHaveText(
        "Recovered server destination",
      );
      expect(refreshes).toBe(1);
      return;
    }
    await page.getByRole("button", { name: "Load profile" }).click();
    if (mode === "logout-race") {
      await expect.poll(() => refreshes).toBe(1);
      await page.getByRole("button", { name: "Logout", exact: true }).click();
    }
    if (mode === "success") {
      await expect(page.locator("#result")).toHaveText("Recovered");
      expect(reads).toBe(6);
      expect(logouts).toBe(0);
    } else {
      await expect(page.getByRole("heading")).toHaveText("Login destination");
      await expect(page.locator("body")).not.toContainText(
        "Private donor content",
      );
      expect(logouts).toBe(1);
      expect(reads).toBeLessThanOrEqual(6);
      if (mode === "logout-race") expect(order).toEqual(["refresh", "logout"]);
    }
    expect(refreshes).toBe(1);
    expect(
      await page.evaluate(() => localStorage.length + sessionStorage.length),
    ).toBe(0);
  });
}
