import { test, expect } from "@playwright/test";
const origin = "http://localhost:3101";
const credentials = { email: "fixture@example.com", password: "Password123" };

test("login/register expose only safe user fields and set host-only secure cookies", async ({
  request,
}) => {
  for (const action of ["login", "register"]) {
    const response = await request.post(`/api/auth/${action}`, {
      headers: { Origin: origin },
      data: { ...credentials, name: "Fixture", role: "DONOR" },
    });
    expect(response.status()).toBe(action === "register" ? 201 : 200);
    const data = await response.json();
    expect(Object.keys(data.data).sort()).toEqual([
      "email",
      "id",
      "name",
      "role",
      "status",
    ]);
    expect(JSON.stringify(data)).not.toMatch(
      /fixture-access|fixture-refresh|never-expose/,
    );
    const cookies = response
      .headersArray()
      .filter((header) => header.name.toLowerCase() === "set-cookie");
    expect(cookies.length).toBeGreaterThanOrEqual(2);
    for (const cookie of cookies) {
      expect(cookie.value).toMatch(/HttpOnly/i);
      expect(cookie.value).toMatch(/Secure/i);
      expect(cookie.value).toMatch(/SameSite=lax/i);
      expect(cookie.value).toMatch(/Path=\//i);
      expect(cookie.value).not.toMatch(/Domain=/i);
    }
    expect(response.headers()["cache-control"]).toBe("no-store");
  }
});

test("untrusted and missing origins, oversized bodies and ADMIN registration never reach upstream", async ({
  request,
}) => {
  const before = await (
    await request.get("http://127.0.0.1:13035/__calls")
  ).json();
  for (const endpoint of ["login", "register", "refresh", "logout"]) {
    for (const headers of [
      { Origin: "https://evil.example" },
      undefined,
    ] as const) {
      const response = await request.post(`/api/auth/${endpoint}`, {
        headers,
        data: credentials,
      });
      expect(response.status()).toBe(403);
      expect(response.headers()["set-cookie"]).toBeUndefined();
    }
  }
  expect(
    (
      await request.patch("/api/users/me", {
        headers: {
          Origin: "https://evil.example",
          Cookie: "accessToken=fixture-access",
        },
        data: { name: "Changed" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/auth/register", {
        headers: { Origin: origin },
        data: { ...credentials, name: "Admin", role: "ADMIN" },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/auth/login", {
        headers: { Origin: origin },
        data: { ...credentials, padding: "x".repeat(17000) },
      })
    ).status(),
  ).toBe(413);
  expect((await request.get("/api/auth/login")).status()).toBe(405);
  expect(
    await (await request.get("http://127.0.0.1:13035/__calls")).json(),
  ).toHaveLength(before.length);
});

test("profile requires a cookie and accepts only allowed update fields", async ({
  request,
}) => {
  expect((await request.get("/api/users/me")).status()).toBe(401);
  const response = await request.patch("/api/users/me", {
    headers: { Origin: origin, Cookie: "accessToken=fixture-access" },
    data: { name: "Changed", role: "ADMIN", password: "ignored" },
  });
  expect(response.status()).toBe(200);
  expect(Object.keys((await response.json()).data).sort()).toEqual([
    "email",
    "id",
    "name",
    "role",
    "status",
  ]);
  const calls = await (
    await request.get("http://127.0.0.1:13035/__calls")
  ).json();
  expect(calls.at(-1).body).toEqual({ name: "Changed" });
});

test("refresh verifies identity, guards render loops, and clears invalid sessions", async ({
  request,
}) => {
  const refreshed = await request.post("/api/auth/refresh", {
    headers: {
      Origin: origin,
      Cookie: "accessToken=expired; refreshToken=fixture-refresh",
    },
    data: { recovery: true, refreshToken: "client-supplied-is-ignored" },
  });
  expect(refreshed.status()).toBe(200);
  expect(JSON.stringify(await refreshed.json())).not.toContain(
    "fixture-refresh",
  );
  expect(refreshed.headers()["set-cookie"]).toContain("sessionRecovery=1");
  for (const cookie of [
    "refreshToken=invalid",
    "refreshToken=fixture-refresh; sessionRecovery=1",
  ]) {
    const failed = await request.post("/api/auth/refresh", {
      headers: { Origin: origin, Cookie: cookie },
      data: { recovery: true },
    });
    expect(failed.status()).toBe(401);
    expect(failed.headers()["set-cookie"]).toContain("Max-Age=0");
  }
});

test("logout clears local cookies even when upstream fails", async ({
  request,
}) => {
  const response = await request.post("/api/auth/logout", {
    headers: {
      Origin: origin,
      Cookie: "accessToken=fixture-access; refreshToken=fixture-refresh",
    },
  });
  expect(response.status()).toBe(200);
  expect((await response.json()).data).toBeNull();
  const cookies = response
    .headersArray()
    .filter((header) => header.name.toLowerCase() === "set-cookie");
  expect(cookies).toHaveLength(3);
  for (const cookie of cookies) expect(cookie.value).toContain("Max-Age=0");
});

test("proxy requires a session and workspace layouts authorize the verified role", async ({
  request,
  page,
}) => {
  for (const [path, cookie, destination] of [
    ["/admin", undefined, "/login?returnTo=%2Fadmin"],
    [
      "/donor/history?page=2",
      "refreshToken=fixture-refresh",
      "/session/recovery?returnTo=%2Fdonor%2Fhistory%3Fpage%3D2",
    ],
    ["/recipient", "accessToken=fixture-access", "/donor"],
    ["/donor", "accessToken=admin-access", "/admin"],
  ] as const) {
    const response = await request.get(path, {
      maxRedirects: 0,
      headers: cookie ? { Cookie: cookie } : undefined,
    });
    expect(response.status(), path).toBe(307);
    const location = new URL(response.headers().location, origin);
    expect(location.pathname + location.search).toBe(destination);
    expect(await response.text()).not.toMatch(/fixture-admin|fixture-donor/);
  }
  for (const [path, cookie, expectedRole] of [
    ["/admin", "accessToken=admin-access", "Admin"],
    ["/donor", "accessToken=fixture-access", "Donor"],
    ["/recipient", "accessToken=recipient-access", "Recipient"],
  ] as const) {
    await page.context().clearCookies();
    await page
      .context()
      .addCookies([
        { name: "accessToken", value: cookie.split("=")[1], url: origin },
      ]);
    await page.goto(path);
    await expect(page.getByText(`${expectedRole} workspace`, { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Welcome, Fixture" }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: `${expectedRole} navigation` }),
    ).toBeVisible();
    await expect(page.getByText("Verified account")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("never-expose");
    await expect(page.locator("body")).not.toContainText("private");
  }
  const blocked = await request.get("/admin", {
    headers: { Cookie: "accessToken=fixture-blocked" },
  });
  expect(blocked.status()).toBe(200);
  expect(await blocked.text()).toContain(
    "Your account cannot open this workspace",
  );
});
