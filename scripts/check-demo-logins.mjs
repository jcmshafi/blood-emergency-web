import assert from "node:assert/strict";

const origin = process.env.DEMO_CHECK_ORIGIN;
if (!origin || !URL.canParse(origin) || new URL(origin).origin !== origin)
  throw new Error("Set DEMO_CHECK_ORIGIN to the exact frontend origin.");

const roles = ["ADMIN", "DONOR", "RECIPIENT"];
const identities = new Set();
for (const role of roles) {
  const response = await fetch(`${origin}/api/auth/demo`, {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ role }),
    redirect: "error",
  });
  const payload = await response.json();
  assert.equal(response.status, 200, `${role} demo login failed`);
  assert.equal(payload.success, true, `${role} response was not successful`);
  assert.equal(payload.data?.role, role, `${role} login returned a different role`);
  assert.equal(typeof payload.data?.id, "string", `${role} identity is missing`);
  assert(!identities.has(payload.data.id), "Demo roles resolved to a duplicate identity");
  identities.add(payload.data.id);

  assert(!/accessToken|refreshToken|password/i.test(JSON.stringify(payload)), "Auth material leaked in the response");
  const cookies = response.headers.getSetCookie();
  assert(cookies.some((cookie) => /^accessToken=/.test(cookie) && /HttpOnly/i.test(cookie)), "HTTP-only access cookie missing");
  assert(cookies.some((cookie) => /^refreshToken=/.test(cookie) && /HttpOnly/i.test(cookie)), "HTTP-only refresh cookie missing");
  const cookieHeader = cookies
    .map((cookie) => cookie.split(";", 1)[0])
    .join("; ");
  const workspace = role.toLowerCase();
  const page = await fetch(`${origin}/${workspace}`, {
    headers: { Cookie: cookieHeader },
    redirect: "manual",
  });
  assert.equal(page.status, 200, `${role} workspace did not render`);
  const html = await page.text();
  assert(
    html.toLowerCase().includes(`${role.toLowerCase()} navigation`),
    `${role} navigation missing from verified workspace`,
  );
  assert(html.includes("Welcome,"), `${role} verified account greeting missing`);
  console.log(`PASS ${role}: verified identity, HTTP-only cookies and protected workspace`);
}
