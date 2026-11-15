import { test, expect } from "@playwright/test";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { FormField } from "../../components/shared/form-field";
import { StatusBadge } from "../../components/shared/status-badge";
import { StatCard } from "../../components/shared/stat-card";
import { DataTable } from "../../components/shared/data-table";
import { EmptyState } from "../../components/shared/empty-state";
import {
  StatCardSkeleton,
  TableSkeleton,
} from "../../components/shared/loading-skeletons";

// Isolated presentation fixtures, never product records or a public demo route.
function Fixture() {
  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 p-4 sm:p-6">
      <h1 className="text-2xl font-semibold">Component verification</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Test count"
          value={0}
          description="Zero is a valid result."
        />
        <StatCardSkeleton />
      </div>
      <FormField
        id="contact"
        label="Contact number"
        hint="Include your country code."
        error="Enter a valid contact number."
        required
      >
        {(attributes) => <Input {...attributes} name="contact" />}
      </FormField>
      <div className="flex flex-wrap gap-3">
        <Button>Continue</Button>
        <Button variant="outline">Cancel</Button>
        <Button disabled>Unavailable</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {(["neutral", "success", "warning", "danger", "info"] as const).map(
          (tone) => (
            <StatusBadge key={tone} tone={tone} label={tone} />
          ),
        )}
      </div>
      <DataTable
        caption="Test records"
        columns={[
          {
            id: "name",
            header: "Name",
            rowHeader: true,
            cell: (row: { id: string; name: string }) => row.name,
          },
          {
            id: "detail",
            header: "Detail",
            cell: () => (
              <span className="whitespace-nowrap">
                Long record detail for horizontal scrolling verification
              </span>
            ),
          },
        ]}
        rows={[{ id: "fixture", name: "Example record" }]}
        rowKey={(row) => row.id}
      />
      <EmptyState
        title="No matching records"
        description="Change your filters to see results."
        action={<Button variant="secondary">Reset filters</Button>}
      />
      <TableSkeleton rows={3} />
    </main>
  );
}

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
const cssFiles = findCss(".next/static");
if (!cssFiles.length) throw new Error("Run npm run build before UI checks.");
const css = cssFiles.map((file) => readFileSync(file, "utf8")).join("\n");

for (const width of [360, 768, 1440]) {
  test(`layout and keyboard access at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.setContent(
      `<!doctype html><html lang="en"><head><style>${css}</style></head><body>${renderToStaticMarkup(<Fixture />)}</body></html>`,
    );
    await expect(page.getByText("0", { exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const input = page.getByRole("textbox", { name: "Contact number" });
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription(
      "Include your country code. Enter a valid contact number.",
    );
    await page.keyboard.type("+8801700000000");
    await expect(input).toHaveValue("+8801700000000");
    await page.keyboard.press("Tab");
    const button = page.getByRole("button", { name: "Continue" });
    await expect(button).toBeFocused();
    expect(
      await button.evaluate(
        (element) => getComputedStyle(element).outlineStyle,
      ),
    ).not.toBe("none");
    expect(
      await button.evaluate(
        (element) => element.getBoundingClientRect().height,
      ),
    ).toBeGreaterThanOrEqual(44);
    await button.evaluate((element) =>
      element.addEventListener("click", () =>
        element.setAttribute("data-activated", "true"),
      ),
    );
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("data-activated", "true");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Tab");
    const region = page.getByRole("region");
    await expect(region).toBeFocused(); // Disabled button is skipped.
    await expect(
      page.getByRole("table", { name: "Test records" }),
    ).toBeVisible();
    if (width === 360) {
      expect(
        await region.evaluate(
          (element) => element.scrollWidth > element.clientWidth,
        ),
      ).toBe(true);
      await page.keyboard.press("End");
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    const skeleton = page
      .getByRole("status")
      .first()
      .locator('[aria-hidden="true"]')
      .first();
    expect(
      await skeleton.evaluate(
        (element) => getComputedStyle(element).animationName,
      ),
    ).toBe("none");
    await page.screenshot({
      path: testInfo.outputPath(`components-${width}.png`),
      fullPage: true,
    });
  });
}

test("semantic token text pairs meet AA contrast", async ({ page }) => {
  await page.setContent(`<style>${css}</style>`);
  const ratios = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    function luminance(token: string) {
      const raw = style.getPropertyValue(token).trim().replace("#", "");
      const hex =
        raw.length === 3
          ? raw
              .split("")
              .map((digit) => digit + digit)
              .join("")
          : raw;
      const values = [0, 2, 4]
        .map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
    }
    return [
      ["--foreground", "--background"],
      ["--muted-foreground", "--muted"],
      ["--primary-foreground", "--primary"],
      ["--accent-foreground", "--accent"],
      ["--success", "--success-surface"],
      ["--warning", "--warning-surface"],
      ["--info", "--info-surface"],
    ].map(([a, b]) => {
      const first = luminance(a),
        second = luminance(b);
      return {
        pair: `${a}/${b}`,
        ratio:
          (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05),
      };
    });
  });
  for (const { pair, ratio } of ratios)
    expect(ratio, pair).toBeGreaterThanOrEqual(4.5);
});

test("empty table offers its recovery action without empty table markup", async ({
  page,
}) => {
  await page.setContent(
    renderToStaticMarkup(
      <DataTable
        caption="Empty records"
        columns={[{ id: "name", header: "Name", cell: (row: string) => row }]}
        rows={[]}
        rowKey={(row) => row}
        emptyAction={<Button>Clear filters</Button>}
      />,
    ),
  );
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByText("No results found")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Clear filters" }),
  ).toBeFocused();
});
