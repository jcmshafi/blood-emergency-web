import { test, expect } from "@playwright/test";
import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

test("server rendering distinguishes verified identity, refresh recovery and terminal expiry", async () => {
  await mkdir(".next/session-check", { recursive: true });
  const bundle = await build({
    stdin: {
      contents: `import { getServerSession } from './lib/auth/session.server'; console.log(JSON.stringify(await getServerSession()));`,
      resolveDir: process.cwd(),
      loader: "ts",
    },
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    write: false,
    plugins: [
      {
        name: "request-cookie-context",
        setup(builder) {
          builder.onResolve({ filter: /^next\/headers$/ }, () => ({
            path: "cookies",
            namespace: "fixture",
          }));
          builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
            contents: `export async function cookies() { const jar = JSON.parse(process.env.TEST_COOKIES); return { get: name => jar[name] ? { value: jar[name] } : undefined, has: name => Boolean(jar[name]) }; }`,
          }));
        },
      },
    ],
  });
  await writeFile(".next/session-check/check.mjs", bundle.outputFiles[0].text);
  for (const [cookies, expected] of [
    [{ accessToken: "fixture-access" }, "authenticated"],
    [{ accessToken: "expired", refreshToken: "fixture-refresh" }, "refresh"],
    [{ refreshToken: "fixture-refresh" }, "refresh"],
    [
      {
        accessToken: "expired",
        refreshToken: "fixture-refresh",
        sessionRecovery: "1",
      },
      "expired",
    ],
    [{}, "expired"],
  ] as const) {
    const result = spawnSync(
      process.execPath,
      ["--conditions=react-server", ".next/session-check/check.mjs"],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          API_BASE_URL: "http://127.0.0.1:13035/api/v1",
          TEST_COOKIES: JSON.stringify(cookies),
        },
      },
    );
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout).state).toBe(expected);
    expect(result.stdout).not.toMatch(
      /fixture-access|fixture-refresh|never-expose/,
    );
  }
});
