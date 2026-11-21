import { test, expect } from "@playwright/test";

test("request metadata and disconnected recovery preserve URL filters and sorting", async ({ page, request }) => {
  const mode = (value: string) => request.get(`http://127.0.0.1:13035/__home-mode/${value}`);
  const path = "/requests?status=OPEN&sortOrder=asc";
  const hydrationErrors: string[] = [];
  page.on("console", message => {
    if (message.type() === "error" && /hydration|hydrating|did not match/i.test(message.text())) hydrationErrors.push(message.text());
  });
  try {
    await mode("data");
    await page.goto(path);
    await expect(page).toHaveTitle("Blood requests | Blood Emergency");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "http://localhost:3101/requests");
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "http://localhost:3101/requests");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Blood requests | Blood Emergency");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Browse recent blood requests/);
    await mode("offline");
    await page.reload();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page).toHaveURL(path);
    await mode("data");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByLabel("Status", { exact: true })).toHaveValue("OPEN");
    await expect(page.getByLabel("Sort order", { exact: true })).toHaveValue("asc");
    await expect(page.getByRole("article")).toHaveCount(1);
    await page.goto("/requests?searchTerm=no-matching-patient");
    await expect(page.getByText("No matching requests", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "View all requests" }).click();
    await expect(page).toHaveURL("/requests");
    await expect(page.getByRole("article")).toHaveCount(4);
    expect(hydrationErrors).toEqual([]);
  } finally {
    await mode("data");
  }
});
