import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "silver-key-group.spec.ts",
  timeout: 45000,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:3005",
    trace: "retain-on-failure",
  },
  reporter: "list",
  webServer: [
    {
      command:
        "pnpm --filter server exec tsx test/fixtures/silver-key-group-server.ts",
      url: "http://127.0.0.1:2572/hi",
      reuseExistingServer: false,
      timeout: 30000,
      env: { PORT: "2572" },
    },
    {
      command: "pnpm --filter web exec nuxt dev --host 127.0.0.1 --port 3005",
      url: "http://127.0.0.1:3005",
      reuseExistingServer: false,
      timeout: 60000,
      env: { NUXT_PUBLIC_COLYSEUS_URL: "http://127.0.0.1:2572" },
    },
  ],
});
