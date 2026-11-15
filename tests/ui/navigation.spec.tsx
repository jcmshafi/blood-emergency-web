import { test, expect } from "@playwright/test";
import { build } from "esbuild";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createSidebarStore } from "../../stores/ui/sidebar-store";
import { isNavigationActive, roleNavigation } from "../../lib/navigation";

function findCss(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory()
      ? findCss(path)
      : entry.name.endsWith(".css")
        ? [path]
        : [];
  });
}
const css = findCss(".next/static")
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");
let script: string;
test.beforeAll(async () => {
  const bundle = await build({
    entryPoints: ["tests/fixtures/navigation-entry.tsx"],
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  });
  script = bundle.outputFiles[0].text;
});

test("sidebar stores are independent, ephemeral, and contain no identity", () => {
  const first = createSidebarStore(),
    second = createSidebarStore();
  first.getState().setOpen(true);
  expect(first.getState().isOpen).toBe(true);
  expect(second.getState().isOpen).toBe(false);
  expect(Object.keys(first.getState()).sort()).toEqual(["isOpen", "setOpen"]);
  expect(
    isNavigationActive("/donor/history/123", {
      href: "/donor/history",
      label: "History",
    }),
  ).toBe(true);
  expect(
    isNavigationActive("/donor/history-other", {
      href: "/donor/history",
      label: "History",
    }),
  ).toBe(false);
  expect(isNavigationActive("/donor/history", roleNavigation.DONOR[0])).toBe(
    false,
  );
});

for (const role of ["ADMIN", "DONOR", "RECIPIENT"] as const) {
  test(`${role} drawer traps focus, closes, and restores its trigger`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.route("http://navigation.test/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<html lang="en"><head><style>${css}</style></head><body><div id="root"></div><script>${script.replaceAll("</script", "<\\/script")}</script></body></html>`,
      }),
    );
    await page.goto(`http://navigation.test/?role=${role}`);
    const trigger = page.getByRole("button", { name: /Open .* navigation/ });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Close menu" }),
    ).toBeFocused();
    await expect(dialog.getByRole("link")).toHaveCount(
      roleNavigation[role].length,
    );
    const hrefs = await dialog
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    expect(hrefs).toEqual(roleNavigation[role].map((item) => item.href));
    await expect(dialog.locator('[aria-current="page"]')).toHaveText(
      roleNavigation[role][1].label,
    );
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("link").last()).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      dialog.getByRole("button", { name: "Close menu" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await dialog.getByRole("link").first().click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    expect(
      await page.evaluate(() => localStorage.length + sessionStorage.length),
    ).toBe(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await trigger.click();
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeHidden();
    await expect(
      page.getByRole("navigation").getByRole("link").first(),
    ).toBeFocused();
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(trigger).toBeVisible();
    await expect(dialog).toBeHidden();
  });
}

for (const width of [360, 768, 1440]) {
  test(`public shell at ${width}px uses live routes and keyboard navigation`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
    const trigger = page.getByRole("button", { name: "Open main navigation" });
    if (width === 360) {
      await trigger.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
    } else {
      await expect(trigger).toBeHidden();
      await expect(
        page
          .getByRole("navigation", { name: "Main navigation", exact: true })
          .getByRole("link", { name: "Home" }),
      ).toHaveAttribute("aria-current", "page");
    }
    const links = page.locator("header a, footer a");
    for (const href of await links.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("href")),
    )) {
      expect(["/", "#main-content"]).toContain(href);
    }
    expect(errors).toEqual([]);
  });
}
