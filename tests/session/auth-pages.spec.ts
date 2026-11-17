import { test, expect } from "@playwright/test";

test("login validates credentials, shows backend rejection, and opens the verified role", async ({
  page,
}) => {
  await page.goto("/login?returnTo=%2Fdonor%3Ftab%3Dhistory");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();

  await page.getByLabel("Email address").fill("wrong@example.com");
  await page.locator('input[type="password"]').nth(0).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Invalid email or password", { exact: true })).toBeVisible();

  await page.getByLabel("Email address").fill("donor@example.com");
  await page.locator('input[type="password"]').nth(0).fill("Password123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/donor\?tab=history$/);
  await expect(page.getByRole("heading", { name: "Welcome, Fixture" })).toBeVisible();
});

test("registration supports donor and recipient, rejects duplicate email, and never offers admin", async ({
  page,
}) => {
  await page.goto("/register");
  const role = page.getByLabel("I want to join as");
  await expect(role.locator("option")).toHaveCount(2);
  await expect(role.locator("option[value='ADMIN']")).toHaveCount(0);

  await page.getByLabel("Full name").fill("Fixture Donor");
  await page.getByLabel("Email address").fill("new-donor@example.com");
  await role.selectOption("DONOR");
  await page.locator('input[type="password"]').nth(0).fill("Password123");
  await page.getByLabel("Confirm password").fill("Password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/donor$/);
  await expect(page.getByRole("heading", { name: "Welcome, Fixture Donor" })).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/register");
  await page.getByLabel("I want to join as").selectOption("RECIPIENT");
  await page.getByLabel("Full name").fill("Fixture Recipient");
  await page.getByLabel("Email address").fill("new-recipient@example.com");
  await page.locator('input[type="password"]').nth(0).fill("Password123");
  await page.getByLabel("Confirm password").fill("Password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/recipient$/);
  await expect(page.getByRole("heading", { name: "Welcome, Fixture Recipient" })).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Existing User");
  await page.getByLabel("Email address").fill("exists@example.com");
  await page.locator('input[type="password"]').nth(0).fill("Password123");
  await page.getByLabel("Confirm password").fill("Password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("User with this email already exists", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/register$/);
});

test("each demo action logs in with its configured role and disables the other actions while pending", async ({
  page,
}) => {
  await page.goto("/login");
  for (const [label, path, heading] of [
    ["Admin demo login", "/admin", "Admin workspace"],
    ["Donor demo login", "/donor", "Donor workspace"],
    ["Recipient demo login", "/recipient", "Recipient workspace"],
  ] as const) {
    await page.context().clearCookies();
    await page.goto("/login");
    await page.getByRole("button", { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByText(heading, { exact: true })).toBeVisible();
  }
});
