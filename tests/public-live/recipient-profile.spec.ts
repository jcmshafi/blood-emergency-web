import { test, expect } from "@playwright/test";

// Mutates the demo recipient's phone and always restores the original values.
test("live recipient profile saves, persists after reload and restores", async ({ page, context }) => {
  const login = await context.request.post("/api/auth/demo", {
    headers: { origin: "http://localhost:3102" }, data: { role: "RECIPIENT" },
  });
  expect(login.ok()).toBe(true);
  await page.goto("/recipient/profile");
  const phone = page.getByLabel("Phone number");
  await expect(phone).toBeVisible();
  const original = await phone.inputValue();
  const changed = original === "01711112222" ? "01733334444" : "01711112222";
  try {
    await phone.fill(changed);
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Profile saved." })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Phone number")).toHaveValue(changed);
    await page.getByLabel("Full name").fill("A");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Name must be at least 2 characters.")).toBeVisible();
  } finally {
    await page.goto("/recipient/profile");
    if ((await page.getByLabel("Phone number").inputValue()) !== original) {
      await page.getByLabel("Phone number").fill(original);
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Profile saved." })).toBeVisible();
    }
  }
});
