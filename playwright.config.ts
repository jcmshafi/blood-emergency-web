import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/ui",
  fullyParallel: true,
  use: { browserName: "chromium", headless: true },
  reporter: "list",
});
