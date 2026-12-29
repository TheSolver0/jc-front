import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  timeout: 45000,
  workers: 1,
  use: { baseURL: "http://localhost:4191" },
  webServer: {
    command: "corepack pnpm --filter @jc/game preview --port 4191 --strictPort",
    url: "http://localhost:4191",
    reuseExistingServer: !process.env.CI,
  },
});
