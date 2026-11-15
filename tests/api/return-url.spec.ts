import { test, expect } from "@playwright/test";
import { safeReturnUrl } from "../../lib/auth/return-url";
test("return URLs cannot redirect externally or loop through authentication handlers", () => {
  for (const value of [
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/%2f%2fevil.test",
    "/login",
    "/api/auth/refresh",
    "/donor/../login",
    "/session/refresh",
    "/donor\n",
  ])
    expect(safeReturnUrl(value)).toBe("/");
  expect(safeReturnUrl("/donor/history?page=2")).toBe("/donor/history?page=2");
  expect(safeReturnUrl("/recipient/requests/abc-123/edit")).toBe(
    "/recipient/requests/abc-123/edit",
  );
});
