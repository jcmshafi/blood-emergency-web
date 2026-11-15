import { test, expect } from "@playwright/test";
import { build } from "esbuild";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

function readCss(directory: string): string {
  return readdirSync(directory, { withFileTypes: true })
    .map((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory()
        ? readCss(path)
        : entry.name.endsWith(".css")
          ? readFileSync(path, "utf8")
          : "";
    })
    .join("\n");
}
let script: string;
test.beforeAll(async () => {
  const result = await build({
    entryPoints: ["tests/fixtures/recovery-entry.tsx"],
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  });
  script = result.outputFiles[0].text;
});

for (const width of [360, 768, 1440]) {
  test(`unknown route returns 404 and recovers home at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Return home" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/");
    await expect(page).toHaveTitle("Blood Emergency");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "A connection that can make a difference.",
    );
  });

  for (const global of [false, true]) {
    test(`${global ? "global" : "page"} render failure supports retry at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.route("http://recovery.test/**", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: `<html lang="en"><head>${global ? "" : `<style>${readCss(".next/static")}</style>`}</head><body><div id="root"></div><script>${script.replaceAll("</script", "<\\/script")}</script></body></html>`,
        }),
      );
      await page.goto(`http://recovery.test/${global ? "?global" : ""}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        global
          ? "We couldn’t open the application"
          : "We couldn’t load this page",
      );
      await expect(page.locator("body")).not.toContainText(
        "PRIVATE_TEST_ERROR",
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const retry = page.getByRole("button", { name: "Try again" });
      await page.keyboard.press("Tab");
      await expect(retry).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(retry).toBeVisible(); // Persistent failure stays recoverable.
      await expect(
        page.getByRole("link", { name: "Return home" }),
      ).toHaveAttribute("href", "/");
      await page.evaluate(() =>
        document.dispatchEvent(new Event("resolve-test-failure")),
      );
      await retry.click();
      await expect(
        page.getByRole("heading", { name: "Recovered content" }),
      ).toBeVisible();
    });
  }
}
