import { test, expect } from "@playwright/test";

test("home metadata and streamed loading remain accessible during slow and disconnected reads", async ({ page, request }) => {
  const hydrationErrors: string[] = [];
  page.on("console", message => {
    if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });
  page.on("pageerror", error => hydrationErrors.push(error.message));
  try {
    await request.get("http://127.0.0.1:13035/__home-mode/slow");
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Someone needs blood");
    await expect(page.getByRole("status", { name: "Loading recent open requests" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Get started", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Preview patient" })).toBeVisible();
    await expect(page.getByRole("status", { name: "Loading recent open requests" })).toHaveCount(0);
    await expect(page).toHaveTitle("Connect with blood donors | Blood Emergency");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^http:\/\/localhost:3101\/?$/);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", /^http:\/\/localhost:3101\/?$/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Connect with blood donors | Blood Emergency");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Find current blood requests/);
    await request.get("http://127.0.0.1:13035/__home-mode/offline");
    await page.reload();
    await expect(page.getByText("Requests are temporarily unavailable", { exact: true })).toBeVisible();
    await request.get("http://127.0.0.1:13035/__home-mode/data");
    await page.getByRole("link", { name: "Try again", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Preview patient" })).toBeVisible();
    expect(hydrationErrors).toEqual([]);
  } finally {
    await request.get("http://127.0.0.1:13035/__home-mode/data");
  }
});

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
