import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/session",
  workers: 1,
  use: { baseURL: "http://localhost:3101" },
  webServer: [
    {
      command: "node tests/fixtures/auth-backend.mjs",
      url: "http://127.0.0.1:13035/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run start -- --port 3101",
      url: "http://localhost:3101",
      reuseExistingServer: false,
      env: {
        API_BASE_URL: "http://127.0.0.1:13035/api/v1",
        APP_ORIGIN: "http://localhost:3101",
        CHECKOUT_TEST_ORIGIN: "http://localhost:13035",
        DEMO_ADMIN_EMAIL: "",
        DEMO_ADMIN_PASSWORD: "",
        DEMO_DONOR_EMAIL: "",
        DEMO_DONOR_PASSWORD: "",
        DEMO_RECIPIENT_EMAIL: "",
        DEMO_RECIPIENT_PASSWORD: "",
      },
    },
  ],
  reporter: "list",
});
