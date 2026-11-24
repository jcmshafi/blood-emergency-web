import { test, expect, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
import { join } from "node:path";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const id = "550e8400-e29b-41d4-a716-446655440000";
const routes = [
  { path: "/recipient", dir: "recipient" },
  { path: "/recipient/requests", dir: "recipient/requests" },
  { path: "/recipient/requests/new", dir: "recipient/requests/new" },
  { path: `/recipient/requests/${id}`, dir: "recipient/requests/[id]" },
  { path: `/recipient/requests/${id}/edit`, dir: "recipient/requests/[id]/edit" },
  { path: "/recipient/profile", dir: "recipient/profile" },
];
const mode = (request: { get(url: string): Promise<unknown> }, value: string) => request.get(`${fixture}/__home-mode/${value}`);
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const appFile = (...parts: string[]) => existsSync(join(process.cwd(), "app/(workspace)", ...parts));

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: origin }]);
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});

test("all six recipient routes render privately with loading boundaries and no overflow", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 360, height: 800 });
  for (const route of routes) {
    expect(appFile(route.dir, "loading.tsx"), `${route.dir} loading.tsx`).toBe(true);
    const response = await page.goto(route.path);
    expect(response?.status(), route.path).toBe(200);
    expect(response?.headers()["cache-control"] ?? "", route.path).toMatch(/no-store|private/);
    await expect(page.getByRole("heading", { level: 1 }).first(), route.path).toBeVisible();
    await expect(page.locator('meta[name="robots"]'), route.path).toHaveAttribute("content", /noindex/);
    expect(await noOverflow(page), route.path).toBe(true);
  }
  expect(errors).toEqual([]);
  expect(appFile("recipient", "error.tsx")).toBe(true);
  expect(appFile("recipient", "requests", "error.tsx")).toBe(true);
  expect(appFile("recipient", "requests", "[id]", "not-found.tsx")).toBe(true);
});

test("recipient routes recover from backend failures with retry", async ({ page, request }) => {
  await mode(request, "error");
  for (const path of ["/recipient", "/recipient/requests", `/recipient/requests/${id}`]) {
    await page.goto(path);
    await expect(page.getByRole("button", { name: "Try again" }), path).toBeVisible();
    await mode(request, "data");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { level: 1 }).first(), path).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
    await mode(request, "error");
  }
});

test("mobile wizard works from the keyboard with step focus and retained values", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/recipient/requests/new");
  const heading = (name: string) => page.getByRole("heading", { level: 2, name });
  await page.getByLabel("Patient name").focus();
  await page.keyboard.type("Keyboard patient");
  await page.getByLabel("Blood group").selectOption("A_POSITIVE");
  await page.getByLabel("Units needed").focus();
  await page.keyboard.type("2");
  await page.keyboard.press("Enter");
  await expect(heading("Hospital and contact")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Hospital name")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Hospital name").focus();
  await page.keyboard.type("Keyboard hospital");
  await page.getByRole("button", { name: "Back", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(heading("Patient details")).toBeFocused();
  await expect(page.getByLabel("Patient name")).toHaveValue("Keyboard patient");
  expect(await noOverflow(page)).toBe(true);
});

test("duplicate submissions send one mutation for edit and profile", async ({ page }) => {
  let patches = 0;
  page.on("request", req => {
    const path = new URL(req.url()).pathname;
    if (req.method() === "PATCH" && (path.startsWith("/api/blood-requests/") || path === "/api/users/me")) patches++;
  });
  await page.goto(`/recipient/requests/${id}/edit`);
  await page.getByLabel("Patient name").fill("Exit double edit");
  await page.getByRole("button", { name: "Save changes" }).dblclick();
  await expect(page).toHaveURL(new RegExp(`/recipient/requests/${id}$`));
  expect(patches).toBe(1);
  await page.goto("/recipient/profile");
  await page.getByLabel("Full name").fill("Exit double profile");
  await page.getByRole("button", { name: "Save profile" }).dblclick();
  await expect(page.getByRole("status").filter({ hasText: "Profile saved." })).toBeVisible();
  expect(patches).toBe(2);
});

test("private pages are not reused across accounts, roles or after logout", async ({ page, context }) => {
  await page.goto("/recipient/profile");
  await expect(page.getByLabel("Full name")).toHaveValue("Fixture");
  const api = await context.request.get("/api/users/me");
  expect(api.headers()["cache-control"] ?? "").toContain("no-store");
  await context.addCookies([{ name: "accessToken", value: "recipient-second", url: origin }]);
  await page.goto(`/recipient/requests/${id}`);
  await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
  await page.goto(`/recipient/requests/${id}/edit`);
  await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
  await expect(page.getByLabel("Patient name")).toHaveCount(0);
  await expect(page.getByText("Owner detail patient")).toHaveCount(0);
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: origin }]);
  await page.goto("/recipient/profile");
  await expect(page).toHaveURL(/\/admin$/);
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: origin }]);
  await page.goto("/recipient/profile");
  await expect(page.getByLabel("Full name")).toBeVisible();
  await page.goto("/about");
  await context.clearCookies();
  await page.goBack();
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  await expect(page.getByLabel("Full name")).toHaveCount(0);
});
