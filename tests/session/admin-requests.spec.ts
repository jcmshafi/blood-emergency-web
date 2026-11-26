import { test, expect, type APIRequestContext } from "@playwright/test";
import { fillHospital, fillPatient } from "../fixtures/create-request-helper";

const origin = "http://localhost:3101";
const fixture = "http://127.0.0.1:13035";
const id = "550e8400-e29b-41d4-a716-446655440000";
const mode = (request: APIRequestContext, value: string) => request.get(`${fixture}/__home-mode/${value}`);
const calls = async (request: APIRequestContext) =>
  (await (await request.get(`${fixture}/__calls`)).json()) as { path: string; method: string; body: Record<string, unknown> }[];
const lastCall = async (request: APIRequestContext, method: string, path: string) =>
  (await calls(request)).filter((call) => call.method === method && call.path === path).at(-1);

test.beforeEach(async ({ context, request }) => {
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: origin }]);
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});
test.afterEach(async ({ request }) => {
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "data");
});

test("admin request list shows every request, uses URL filters and links to admin detail", async ({ page, request }) => {
  await page.goto("/admin/requests");
  await expect(page).toHaveTitle("Blood requests | Blood Emergency");
  await expect(page.getByRole("heading", { level: 1, name: "Blood requests" })).toBeVisible();
  await expect(page.getByText("Showing 1 to 4 of 4 requests.")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(4);
  const first = page.getByRole("article").first();
  await expect(first.getByRole("link", { name: "Manage request" })).toHaveAttribute("href", `/admin/requests/${id}`);
  await expect(page.getByRole("link", { name: /sign in|donor workspace/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Create blood request" })).toHaveAttribute("href", "/admin/requests/new");

  await page.getByLabel("Status").selectOption("OPEN");
  await expect(page).toHaveURL(/\/admin\/requests\?.*status=OPEN/);
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("article").getByRole("link", { name: "Manage request" }).click();
  await expect(page).toHaveURL(`/admin/requests/${id}`);

  await page.goto("/admin/requests?status=BOGUS&limit=999&page=abc");
  await expect(page.getByText("Showing 1 to 4 of 4 requests.")).toBeVisible();
  await mode(request, "error");
  await page.goto("/admin/requests");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await mode(request, "empty");
  await page.goto("/admin/requests");
  await expect(page.getByText("No requests yet")).toBeVisible();
  await mode(request, "data");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("admin creates a request through the shared wizard in the admin context", async ({ page, request }) => {
  await page.goto("/admin/requests/new");
  await expect(page.getByRole("heading", { level: 1, name: "Create blood request" })).toBeVisible();
  await fillPatient(page, "Admin created patient");
  await fillHospital(page);
  await page.getByRole("button", { name: "Create request", exact: true }).dblclick();
  await expect(page.getByRole("heading", { name: "Request created" })).toBeVisible();
  await expect(page.getByRole("link", { name: "View request" })).toHaveAttribute("href", `/admin/requests/${id}`);
  await expect(page.getByRole("link", { name: "Blood requests" }).last()).toHaveAttribute("href", "/admin/requests");
  const posts = (await calls(request)).filter((call) => call.method === "POST" && call.path === "/api/v1/blood-requests");
  expect(posts).toHaveLength(1);
  expect(posts[0].body).toMatchObject({ patientName: "Admin created patient", bloodGroup: "O_POSITIVE", unitsNeeded: 2 });

  // An unconfirmed result points back to the admin list, not the recipient workspace.
  await page.goto("/admin/requests/new");
  await fillPatient(page);
  await fillHospital(page);
  await mode(request, "error");
  await page.getByRole("button", { name: "Create request", exact: true }).click();
  await expect(page.getByText(/Check Blood requests before starting another request/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Check Blood requests" })).toHaveAttribute("href", "/admin/requests");
});

test("admin request detail is shared but read-only for assignments, and edit sends only changes", async ({ page, request }) => {
  await page.goto(`/admin/requests/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Owner detail patient" })).toBeVisible();
  await expect(page.getByText("Blood request", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to Blood requests" })).toHaveAttribute("href", "/admin/requests");
  await expect(page.getByRole("heading", { name: "Donor assignments" })).toBeVisible();
  await expect(page.getByText("Assigned donor 1")).toBeVisible();
  // Assignment completion/cancellation stays with the owner workspace.
  await expect(page.getByRole("button", { name: /Complete donation|Cancel assignment|Confirm completion/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Matching donors" })).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("NEVER-RENDER-EMAIL");

  await page.getByRole("link", { name: "Edit request", exact: true }).click();
  await expect(page).toHaveURL(`/admin/requests/${id}/edit`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("No changes to save.")).toBeVisible();
  await page.getByLabel("Patient name").fill("Admin edited patient");
  await page.getByRole("button", { name: "Save changes" }).dblclick();
  await expect(page).toHaveURL(`/admin/requests/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Admin edited patient" })).toBeVisible();
  const patches = (await calls(request)).filter((call) => call.method === "PATCH" && call.path === `/api/v1/blood-requests/${id}`);
  expect(patches).toHaveLength(1);
  expect(patches[0].body).toEqual({ patientName: "Admin edited patient" });
  await page.goto("/admin/requests");
  await expect(page.getByRole("heading", { name: "Admin edited patient" })).toBeVisible();
});

test("admin cancels and deletes requests with confirmation and refreshed state", async ({ page, request }) => {
  await page.goto(`/admin/requests/${id}`);
  const dialog = page.getByRole("alertdialog");
  await page.getByRole("button", { name: "Cancel request", exact: true }).click();
  await expect(dialog).toContainText("remains visible in the request list");
  await dialog.getByRole("button", { name: "Confirm cancel" }).click();
  await expect(page).toHaveURL(`/admin/requests/${id}`);
  await expect(page.getByText("Cancelled", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel request", exact: true })).toHaveCount(0);
  expect((await lastCall(request, "PATCH", `/api/v1/blood-requests/${id}`))?.body).toEqual({ status: "CANCELLED" });

  await page.getByRole("button", { name: "Delete request", exact: true }).click();
  await expect(dialog).toContainText("removes the request from public discovery and active lists");
  await dialog.getByRole("button", { name: "Confirm delete" }).dblclick();
  await expect(page).toHaveURL(/\/admin\/requests$/);
  await expect(page.getByRole("article").filter({ hasText: "OPEN patient" })).toHaveCount(0);
  expect((await calls(request)).filter((call) => call.method === "DELETE")).toHaveLength(1);
  await page.goto(`/admin/requests/${id}`);
  await expect(page.getByRole("heading", { name: "Request unavailable" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to Blood requests" })).toHaveAttribute("href", "/admin/requests");

  // A failed delete keeps the request and points back to the list.
  await request.get(`${fixture}/__edit-reset`);
  await mode(request, "action-denied");
  await page.goto(`/admin/requests/${id}`);
  await page.getByRole("button", { name: "Delete request", exact: true }).click();
  await dialog.getByRole("button", { name: "Confirm delete" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(`/admin/requests/${id}`);
});

test("admin request handlers and routes are admin-only and recipient routes stay recipient-only", async ({ page, context, request }) => {
  const headers = { origin };
  const post = (data: unknown, h: Record<string, string> = headers) => context.request.post("/api/admin/requests", { headers: h, data });
  const patch = (target: string, data: unknown, h: Record<string, string> = headers) =>
    context.request.patch(`/api/admin/requests/${target}`, { headers: h, data });
  const mutationCalls = async () => (await calls(request)).filter((call) => call.path.includes("/blood-requests") || call.path.includes("/donations/")).length;
  const before = await mutationCalls();
  expect((await post({}, { origin: "https://untrusted.test" })).status()).toBe(403);
  expect((await post({ role: "ADMIN" })).status()).toBe(400);
  expect((await patch("not-a-uuid", { patientName: "X" })).status()).toBe(400);
  expect((await patch(id, { requesterId: "someone-else" })).status()).toBe(400);
  expect((await context.request.delete(`/api/admin/requests/${id}`, { headers, data: {} })).status()).toBe(400);
  expect((await context.request.post(`/api/admin/requests/${id}/cancel`, { headers, data: { confirm: "delete" } })).status()).toBe(400);
  expect(await mutationCalls()).toBe(before);

  // Other roles and signed-out callers cannot use the admin handlers.
  for (const token of ["recipient-access", "donor-access"]) {
    await context.clearCookies();
    await context.addCookies([{ name: "accessToken", value: token, url: origin }]);
    expect((await post({})).status(), token).toBe(403);
    expect((await patch(id, { patientName: "X" })).status(), token).toBe(403);
    expect((await context.request.delete(`/api/admin/requests/${id}`, { headers, data: { confirm: "delete" } })).status(), token).toBe(403);
  }
  await context.clearCookies();
  expect((await post({})).status()).toBe(401);

  // The admin does not gain the recipient workspace or its mutation handlers.
  await context.addCookies([{ name: "accessToken", value: "admin-access", url: origin }]);
  expect((await context.request.post("/api/blood-requests", { headers, data: {} })).status()).toBe(403);
  expect((await context.request.patch(`/api/blood-requests/${id}`, { headers, data: { patientName: "X" } })).status()).toBe(403);
  expect((await context.request.delete(`/api/blood-requests/${id}`, { headers, data: { confirm: "delete" } })).status()).toBe(403);
  await page.goto("/recipient/requests");
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto(`/recipient/requests/${id}`);
  await expect(page).toHaveURL(/\/admin$/);

  // And the admin pages are closed to everyone else.
  await context.clearCookies();
  await context.addCookies([{ name: "accessToken", value: "recipient-access", url: origin }]);
  for (const path of ["/admin/requests", "/admin/requests/new", `/admin/requests/${id}`, `/admin/requests/${id}/edit`]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/recipient$/);
  }
  await context.clearCookies();
  await page.goto("/admin/requests?status=OPEN");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fadmin%2Frequests%3Fstatus%3DOPEN/);
});
