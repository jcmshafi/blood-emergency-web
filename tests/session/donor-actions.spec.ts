import { test, expect, type APIRequestContext } from "@playwright/test";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const open = "550e8400-e29b-41d4-a716-446655440000";
const matched = "550e8400-e29b-41d4-a716-446655440001";
const closed = "550e8400-e29b-41d4-a716-446655440002";
const assignment = (n: number) => `950e8400-e29b-41d4-a716-${String(n).padStart(12, "0")}`;

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "donor-access", url: origin }]);
  await request.get(`${fixture}/__edit-reset`);
  await request.get(`${fixture}/__home-mode/data`);
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await request.get(`${fixture}/__home-mode/data`);
});

const accepts = async (request: APIRequestContext) =>
  (await (await request.get(`${fixture}/__accepts`)).json()) as Record<string, unknown>[];
const calls = async (request: APIRequestContext) =>
  (await (await request.get(`${fixture}/__calls`)).json()) as { path: string; method: string; body: Record<string, unknown> }[];
const lastDonationCall = async (request: APIRequestContext) =>
  (await calls(request)).filter((call) => call.path.includes("/donations/")).at(-1);
const mode = (request: APIRequestContext, value: string) => request.get(`${fixture}/__home-mode/${value}`);

test("donor accepts from request detail and every backend rejection is shown", async ({ page, request }) => {
  await page.goto(`/requests/${open}`);
  const accept = page.getByRole("button", { name: "Accept this request" });
  const notes = page.getByLabel(/Note for the recipient/);
  const message = page.locator("form p[role=alert]");
  await expect(accept).toBeEnabled();
  await expect(page.getByRole("link", { name: "Open donor workspace" })).toHaveAttribute("href", "/donor");

  // Validation happens before any request is made.
  await notes.fill("x".repeat(501));
  await accept.click();
  await expect(page.getByText("Notes cannot exceed 500 characters")).toBeVisible();
  expect(await accepts(request)).toEqual([]);

  // Backend rejections are surfaced unchanged and the form stays usable.
  const rejections: [string, string][] = [
    ["accept-unavailable", "currently marked as unavailable"],
    ["accept-cooldown", "Medical cooldown in effect"],
    ["accept-incompatible", "not biologically compatible"],
    ["accept-closed", "already been fulfilled or closed"],
    ["accept-duplicate", "already accepted this blood request"],
    ["accept-profile", "set up your donor profile"],
  ];
  for (const [value, text] of rejections) {
    await mode(request, value);
    await notes.fill("Can come tonight");
    await accept.click();
    await expect(message.filter({ hasText: text })).toBeVisible();
    await expect(accept).toBeEnabled();
    // Conflicts (409) point the donor to their history so they can see the existing assignment.
    const link = page.getByRole("link", { name: "Check my donation history" });
    if (value === "accept-closed" || value === "accept-duplicate") await expect(link).toBeVisible();
    else await expect(link).toHaveCount(0);
  }

  // Field-level backend error is attached to the field.
  await mode(request, "accept-field");
  await notes.fill("short");
  await accept.click();
  await expect(notes).toHaveAttribute("aria-invalid", "true");
  await expect(notes).toHaveValue("short");

  // An unconfirmed (5xx) result locks the form and asks the donor to check history.
  await mode(request, "accept-error");
  await accept.click();
  await expect(page.getByText(/could not confirm whether your acceptance/i)).toBeVisible();
  await expect(accept).toBeDisabled();
  await expect(page.getByRole("link", { name: "Check my donation history" })).toBeVisible();

  // Success: one request, trimmed optional note, pending state, no duplicate on double click.
  await mode(request, "data");
  await request.get(`${fixture}/__edit-reset`);
  await page.reload();
  await page.getByLabel(/Note for the recipient/).fill("  Arriving at 10am  ");
  await page.getByRole("button", { name: "Accept this request" }).dblclick();
  await expect(page.getByText("You accepted this request.")).toBeVisible();
  expect(await accepts(request)).toEqual([{ requestId: open, notes: "Arriving at 10am" }]);

  await page.getByRole("link", { name: "View assignment" }).click();
  await expect(page).toHaveURL(/\/donor\/history\?status=ASSIGNED$/);
  const added = page.getByRole("article").filter({ hasText: "OPEN patient" });
  await expect(added).toContainText("Assigned");
  await expect(added).toContainText("1 of 2 units assigned");
  await expect(added).toContainText("Arriving at 10am");
  await expect(page.getByRole("article")).toHaveCount(4);

  // Accepting the same request again is rejected by the backend.
  await page.goto(`/requests/${open}`);
  await page.getByRole("button", { name: "Accept this request" }).click();
  await expect(message.filter({ hasText: "already accepted this blood request" })).toBeVisible();

  // A request with remaining capacity can be accepted while MATCHED; closed ones offer no form.
  await page.goto(`/requests/${matched}`);
  await expect(page.getByRole("button", { name: "Accept this request" })).toBeVisible();
  await page.goto(`/requests/${closed}`);
  await expect(page.getByRole("button", { name: /accept/i })).toHaveCount(0);
});

test("accept form is limited to signed-in donors", async ({ page, context }) => {
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: origin }]);
  await page.goto(`/requests/${open}`);
  await expect(page.getByRole("link", { name: "Open recipient workspace" })).toBeVisible();
  await expect(page.getByRole("button", { name: /accept/i })).toHaveCount(0);
  await context.clearCookies();
  await page.goto(`/requests/${open}`);
  await expect(page.getByRole("link", { name: "Sign in to continue" })).toBeVisible();
  await expect(page.getByRole("button", { name: /accept/i })).toHaveCount(0);
});

test("completion and cancellation are final, update cooldown and availability, and handle conflicts", async ({ page, context, request }) => {
  const card = (name: string) => page.getByRole("article").filter({ hasText: name });
  const dialog = page.getByRole("alertdialog");
  const stat = (label: string) => page.locator("dl").filter({ hasText: label }).locator("dd").first();

  // Populate the identity-scoped profile cache, then navigate client-side to history.
  await page.goto("/donor/profile");
  await expect(page.getByRole("switch", { name: "Available to donate" })).toHaveAttribute("aria-checked", "true");
  const nav = page.getByRole("navigation", { name: "Donor navigation" });
  await nav.getByRole("link", { name: "Donation history" }).click();
  await expect(page).toHaveURL(/\/donor\/history$/);

  // Terminal assignments are final: no controls on completed or cancelled rows.
  await page.getByLabel("Status").selectOption("COMPLETED");
  await expect(page.getByRole("article").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Complete donation" })).toHaveCount(0);
  await page.getByLabel("Status").selectOption("CANCELLED");
  await expect(page.getByRole("article").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel assignment" })).toHaveCount(0);

  await page.getByLabel("Status").selectOption("ASSIGNED");
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(card("History patient 2")).toContainText("1 of 2 units assigned");
  await expect(card("History patient 2")).toContainText("Only completed assignments count as donations");

  // Cancel: confirmation dialog, optional note, pending state, row leaves the filter.
  await card("History patient 2").getByRole("button", { name: "Cancel assignment" }).click();
  await expect(dialog.getByText("Cancel assignment?")).toBeVisible();
  await dialog.getByLabel(/Notes/).fill("Cannot travel");
  await dialog.getByRole("button", { name: "Confirm cancellation" }).click();
  await expect(dialog.getByText("Updating assignment...")).toBeVisible();
  await expect(card("History patient 2")).toHaveCount(0);
  await expect(page.getByRole("article")).toHaveCount(2);
  expect(await lastDonationCall(request)).toMatchObject({
    path: `/api/v1/donations/${assignment(2)}/status`,
    method: "PATCH",
    body: { status: "CANCELLED", notes: "Cannot travel" },
  });
  await expect(stat("Cancelled")).toHaveText("3");
  await expect(stat("Completed")).toHaveText("7");

  // Complete: cooldown starts, availability is off, totals move from active to completed.
  await card("History patient 6").getByRole("button", { name: "Complete donation" }).click();
  await expect(dialog.getByText(/starts your 90-day cooldown/)).toBeVisible();
  await dialog.getByRole("button", { name: "Confirm completion" }).click();
  await expect(card("History patient 6")).toHaveCount(0);
  await expect(stat("Completed")).toHaveText("8");
  await expect(stat("Active")).toHaveText("1");
  await expect(page.getByText("In cooldown")).toBeVisible();
  await expect(page.getByText("Not currently available")).toBeVisible();
  expect(await lastDonationCall(request)).toMatchObject({
    path: `/api/v1/donations/${assignment(6)}/status`,
    body: { status: "COMPLETED" },
  });

  // The cached profile snapshot was dropped, so the profile route shows the new availability.
  await nav.getByRole("link", { name: "Profile & availability" }).click();
  await expect(page.getByRole("switch", { name: "Not available" })).toHaveAttribute("aria-checked", "false");

  // The overview also shows the new totals.
  await page.goto("/donor");
  await expect(stat("Donations completed")).toHaveText("8");

  // Rejected and uncertain updates leave the assignment in place and explain why.
  await page.goto("/donor/history?status=ASSIGNED");
  await expect(card("History patient 10")).toBeVisible();
  await mode(request, "assignment-denied");
  await card("History patient 10").getByRole("button", { name: "Complete donation" }).click();
  await dialog.getByRole("button", { name: "Confirm completion" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Assignment update rejected");
  await expect(dialog.getByRole("button", { name: "Refresh history" })).toBeVisible();
  await page.reload();
  await mode(request, "assignment-error");
  await card("History patient 10").getByRole("button", { name: "Cancel assignment" }).click();
  await dialog.getByRole("button", { name: "Confirm cancellation" }).click();
  await expect(dialog.getByRole("alert")).toContainText("could not confirm the result");
  // The modal hides the page from the accessibility tree, so check the DOM directly.
  await expect(page.locator("article").filter({ hasText: "History patient 10" })).toBeVisible();
  await mode(request, "data");

  // Conflict: the assignment was completed elsewhere after this page loaded.
  await page.reload();
  await card("History patient 10").getByRole("button", { name: "Cancel assignment" }).click();
  const stale = await context.request.patch(`/api/donor/assignments/${assignment(10)}`, {
    headers: { origin },
    data: { status: "COMPLETED" },
  });
  expect(stale.status()).toBe(200);
  await dialog.getByRole("button", { name: "Confirm cancellation" }).click();
  await expect(dialog.getByRole("alert")).toContainText("already been completed and cannot be modified");
  await dialog.getByRole("button", { name: "Refresh history" }).click();
  await expect(page.getByText("No matching assignments")).toBeVisible();
});

test("donor action handlers validate origin, role, identifiers and bodies", async ({ context, request }) => {
  const accept = (id: string, headers: Record<string, string>, data: unknown) =>
    context.request.post(`/api/donor/requests/${id}/accept`, { headers, data });
  const update = (id: string, headers: Record<string, string>, data: unknown) =>
    context.request.patch(`/api/donor/assignments/${id}`, { headers, data });

  const donationCalls = async () => (await calls(request)).filter((call) => call.path.includes("/donations/")).length;
  const before = await donationCalls();
  expect((await accept(open, { origin: "https://untrusted.test" }, {})).status()).toBe(403);
  expect((await accept("not-a-uuid", { origin }, {})).status()).toBe(400);
  expect((await accept(open, { origin }, { donorId: "someone-else" })).status()).toBe(400);
  expect((await accept(open, { origin }, { notes: "x".repeat(501) })).status()).toBe(400);
  expect((await update(assignment(2), { origin: "https://untrusted.test" }, { status: "COMPLETED" })).status()).toBe(403);
  expect((await update("not-a-uuid", { origin }, { status: "COMPLETED" })).status()).toBe(400);
  expect((await update(assignment(2), { origin }, { status: "ASSIGNED" })).status()).toBe(400);
  expect((await update(assignment(2), { origin }, { status: "COMPLETED", donorId: "x" })).status()).toBe(400);
  expect(await accepts(request)).toEqual([]);
  expect(await donationCalls()).toBe(before);

  // Terminal assignment cannot be changed again (backend reason is passed through).
  const terminal = await update(assignment(1), { origin }, { status: "CANCELLED" });
  expect(terminal.status()).toBe(400);
  expect((await terminal.json()).message).toContain("cannot be modified");

  // Another role cannot use donor handlers.
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: origin }]);
  const recipient = await accept(open, { origin }, {});
  expect(recipient.status()).toBe(403);
  expect((await update(assignment(2), { origin }, { status: "COMPLETED" })).status()).toBe(403);
  await context.clearCookies();
  expect((await accept(open, { origin }, {})).status()).toBe(401);
  expect((await update(assignment(2), { origin }, { status: "COMPLETED" })).status()).toBe(401);
  expect(await accepts(request)).toEqual([]);
});
