import { test, expect } from "@playwright/test";

test("request filters restore bookmarks, update results, clear and survive history navigation", async ({
  page,
  request,
}) => {
  await request.get("http://127.0.0.1:13035/__home-mode/data");
  await page.goto(
    "/requests?searchTerm=OPEN+patient&bloodGroup=O_POSITIVE&urgency=URGENT&status=OPEN",
  );
  const search = page.getByRole("searchbox", { name: "Search requests" });
  const blood = page.getByLabel("Blood group", { exact: true });
  const urgency = page.getByLabel("Urgency", { exact: true });
  const status = page.getByLabel("Status", { exact: true });
  await expect(search).toHaveValue("OPEN patient");
  await expect(blood).toHaveValue("O_POSITIVE");
  await expect(urgency).toHaveValue("URGENT");
  await expect(status).toHaveValue("OPEN");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.reload();
  await expect(search).toHaveValue("OPEN patient");
  await expect(page.getByRole("article")).toHaveCount(1);
  await blood.selectOption("A_POSITIVE");
  await expect(page).toHaveURL(/bloodGroup=A_POSITIVE/);
  await expect(
    page.getByText("No matching requests", { exact: true }),
  ).toBeVisible();
  await page.goBack();
  await expect(blood).toHaveValue("O_POSITIVE");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.goForward();
  await expect(blood).toHaveValue("A_POSITIVE");
  await expect(
    page.getByText("No matching requests", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/requests$/);
  await expect(search).toHaveValue("");
  await expect(page.getByRole("article")).toHaveCount(4);
  await search.fill("MATCHED patient");
  await expect(page).toHaveURL(/searchTerm=MATCHED\+patient/);
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article").getByRole("heading")).toHaveText(
    "MATCHED patient",
  );
  await urgency.selectOption("CRITICAL");
  await expect(
    page.getByText("No matching requests", { exact: true }),
  ).toBeVisible();
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("malformed URL values normalize independently and invalid search never reaches the API", async ({
  page,
  request,
}) => {
  await page.goto(
    "/requests?bloodGroup=BAD&urgency=URGENT&status=OPEN&status=CANCELLED&page=50&unexpected=yes",
  );
  await expect(page.getByLabel("Blood group", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Urgency", { exact: true })).toHaveValue(
    "URGENT",
  );
  await expect(page.getByLabel("Status", { exact: true })).toHaveValue("");
  await expect(page.getByRole("article")).toHaveCount(4);
  const queries = () =>
    request
      .get("http://127.0.0.1:13035/__request-queries")
      .then((response) => response.json());
  const last = (await queries()).at(-1);
  expect(last.page).toBe("1");
  expect(last.bloodGroup).toBeUndefined();
  expect(last.status).toBeUndefined();
  expect(last.unexpected).toBeUndefined();
  const search = page.getByRole("searchbox", { name: "Search requests" });
  const before = (await queries()).length;
  await search.fill("x".repeat(201));
  await expect(page.getByText("Use 200 characters or fewer.")).toBeVisible();
  expect((await queries()).length).toBe(before);
  await search.fill("Dhaka");
  await page
    .getByRole("button", { name: "Apply filters", exact: true })
    .click();
  await expect(page).toHaveURL(/searchTerm=Dhaka&urgency=URGENT$/);
  expect(new URL(page.url()).searchParams.has("page")).toBe(false);
});
