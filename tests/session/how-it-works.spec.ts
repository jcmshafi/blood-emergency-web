import { test, expect } from "@playwright/test";

test("how it works metadata, journeys and keyboard FAQs work without backend data", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) errors.push(message.text());
  });
  try {
    await request.get("http://127.0.0.1:13035/__home-mode/offline");
    await page.goto("/how-it-works");
    await expect(page).toHaveTitle("How It Works | Blood Emergency");
    // Static metadata uses the origin configured for the production build.
    const canonical = new URL("/how-it-works", process.env.APP_ORIGIN || "http://localhost:3000").href;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "How It Works | Blood Emergency");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Explore the donor and recipient journeys/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("From a shared need to a coordinated next step.");
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    const journeys = page.getByRole("navigation", { name: "Choose your journey" });
    for (const [name, id] of [["I need a donor", "recipients"], ["I want to donate", "donors"]]) {
      await journeys.getByRole("link", { name }).focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect(page.locator(`#${id}`)).toBeInViewport();
    }
    for (const details of await page.locator("details").all()) {
      await details.locator("summary").focus();
      await page.keyboard.press("Enter");
      await expect(details).toHaveAttribute("open", "");
      await expect(details.locator("p")).toBeVisible();
      await page.keyboard.press("Space");
      await expect(details).not.toHaveAttribute("open");
    }
    await expect(page.getByRole("link", { name: "Create a recipient account" })).toHaveAttribute("href", "/register");
    await expect(page.getByRole("link", { name: "Create a donor account" })).toHaveAttribute("href", "/register");
    await page.getByRole("main").getByRole("link", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(errors).toEqual([]);
  } finally {
    await request.get("http://127.0.0.1:13035/__home-mode/data");
  }
});
