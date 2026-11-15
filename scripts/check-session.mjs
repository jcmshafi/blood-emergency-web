import assert from "node:assert/strict";
const origin = process.env.SESSION_TEST_ORIGIN;
const email = process.env.DEMO_EMAIL;
const password = process.env.DEMO_PASSWORD;
if (!origin || !email || !password)
  throw new Error(
    "Set SESSION_TEST_ORIGIN, DEMO_EMAIL and DEMO_PASSWORD for the designated demo account.",
  );
const jar = new Map();
async function call(path, method = "GET", body) {
  const response = await fetch(origin + path, {
    method,
    headers: {
      Origin: origin,
      Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  for (const header of response.headers.getSetCookie()) {
    const [pair] = header.split(";");
    const index = pair.indexOf("=");
    const name = pair.slice(0, index),
      value = pair.slice(index + 1);
    if (/Max-Age=0/i.test(header)) jar.delete(name);
    else jar.set(name, value);
  }
  const payload = await response.json();
  assert(
    !JSON.stringify(payload).match(/accessToken|refreshToken|password/),
    "Response must not expose credentials",
  );
  return { status: response.status, payload };
}
assert.equal(
  (await call("/api/auth/login", "POST", { email, password })).status,
  200,
  "Demo login failed",
);
assert(jar.has("accessToken") && jar.has("refreshToken"));
assert.equal((await call("/api/users/me")).status, 200);
jar.set("accessToken", "invalid-access-for-recovery-check");
assert.equal((await call("/api/users/me")).status, 401);
assert.equal((await call("/api/auth/refresh", "POST", {})).status, 200);
assert.equal((await call("/api/users/me")).status, 200);
console.log(
  "PASS real demo login, safe profile, rejected access and refresh recovery",
);
jar.set("refreshToken", "invalid-refresh-for-expiry-check");
assert.equal((await call("/api/auth/refresh", "POST", {})).status, 401);
assert.equal(jar.size, 0);
assert.equal((await call("/api/auth/logout", "POST")).status, 200);
console.log(
  "PASS invalid refresh clears cookies; logout succeeds; no tokens in responses",
);
