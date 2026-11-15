import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

// Uses the real server-only adapter in Node's react-server condition.
// No cookie/token is loaded and no database write is performed.
if (!process.env.API_BASE_URL)
  throw new Error("Set API_BASE_URL to the running Express /api/v1 URL.");
await mkdir(".next/api-check", { recursive: true });
const bundle = await build({
  stdin: {
    contents: `import { serverApi } from './lib/api/api.server';
import { currentUserSchema } from './lib/api/contracts';
import { ApiError } from './lib/api/errors';
for (const accessToken of [undefined, 'invalid-smoke-test-token']) {
  try {
    await serverApi('/users/me', currentUserSchema, { accessToken });
    throw new Error('Expected an unauthorized response');
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    console.log('PASS /users/me: ' + (accessToken ? 'invalid token' : 'no session') + ' => 401; normalized issues=' + error.issues.length);
  }
}`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  write: false,
});
await writeFile(".next/api-check/check.mjs", bundle.outputFiles[0].text);
const result = spawnSync(
  process.execPath,
  ["--conditions=react-server", ".next/api-check/check.mjs"],
  { stdio: "inherit", env: process.env },
);
process.exitCode = result.status ?? 1;
