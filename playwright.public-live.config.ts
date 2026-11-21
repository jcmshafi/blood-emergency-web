import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/public-live",
  workers: 1,
  timeout: 60_000,
  use: { baseURL: "http://localhost:3102" },
  webServer: {
    command: "npm run start -- --port 3102",
    url: "http://localhost:3102",
    reuseExistingServer: false,
    env: {
      API_BASE_URL: process.env.PUBLIC_TEST_API_URL || "http://localhost:13034/api/v1",
      APP_ORIGIN: "http://localhost:3102",
    },
  },
  reporter: "list",
});
