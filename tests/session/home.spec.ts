import { test, expect } from "@playwright/test";

test("home renders live preview, empty and unavailable states without hiding its calls to action", async ({
  page,
  request,
}) => {
  try {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Someone needs blood",
    );
    await expect(
      page.getByRole("heading", { name: "Preview patient" }),
    ).toBeVisible();
    await expect(
      page.getByText("Preview hospital", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("2 units requested · Open request"),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sign in as a donor" }),
    ).toHaveAttribute("href", "/login?returnTo=%2Fdonor");
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    }
    await request.get("http://127.0.0.1:13035/__home-mode/empty");
    await page.reload();
    await expect(
      page.getByText("No open requests right now", { exact: true }),
    ).toBeVisible();
    await request.get("http://127.0.0.1:13035/__home-mode/error");
    await page.reload();
    await expect(
      page.getByText("Requests are temporarily unavailable", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Try again", exact: true }),
    ).toHaveAttribute("href", "/");
    await request.get("http://127.0.0.1:13035/__home-mode/data");
    await page.getByRole("link", { name: "Try again", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Preview patient" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Get started", exact: true }).click();
    await expect(page).toHaveURL(/\/register$/);
  } finally {
    await request.get("http://127.0.0.1:13035/__home-mode/data");
  }
});
