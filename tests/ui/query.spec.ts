import { test, expect } from "@playwright/test";
import { build } from "esbuild";

test("identity provider isolates all three demo roles, rejects stale hydration and clears on logout", async ({
  page,
}) => {
  const result = await build({
    entryPoints: ["tests/fixtures/query-entry.tsx"],
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  });
  await page.route("http://query.test/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<html><body><div id="root"></div><script>${result.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body></html>`,
    }),
  );
  await page.goto("http://query.test");
  const status = page.getByRole("status").first();
  await expect(status).toHaveText("DONOR private data");
  for (const role of ["ADMIN", "RECIPIENT"]) {
    await page.getByRole("button", { name: role, exact: true }).click();
    await expect(status).not.toContainText("DONOR");
    await expect(status).toHaveText(`${role} private data`);
    await page.getByRole("button", { name: "Inspect cache" }).click();
    await expect(page.locator("#cache")).toHaveText("1");
  }
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(status).toHaveText("Signed out");
  await page.getByRole("button", { name: "Inspect cache" }).click();
  await expect(page.locator("#cache")).toHaveText("0");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});
