import { test, expect } from "@playwright/test";

test("about metadata and navigation remain usable without backend data", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) errors.push(message.text());
  });
  try {
    await request.get("http://127.0.0.1:13035/__home-mode/offline");
    await page.goto("/about");
    await expect(page).toHaveTitle("About | Blood Emergency");
    // This static route uses APP_ORIGIN at build time, not the test server's runtime origin.
    const origin = process.env.APP_ORIGIN || "http://localhost:3000";
    const canonical = new URL("/about", origin).href;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "About | Blood Emergency");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Learn how Blood Emergency/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("A community built around the willingness to help.");
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "Sign in", exact: true })).toHaveAttribute("href", "/login");
    await expect(main.getByRole("link", { name: "See current requests" })).toHaveAttribute("href", "/#requests");
    const join = main.getByRole("link", { name: "Join the community" });
    await join.focus();
    await expect(join).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/register$/);
    expect(errors).toEqual([]);
  } finally {
    await request.get("http://127.0.0.1:13035/__home-mode/data");
  }
});
