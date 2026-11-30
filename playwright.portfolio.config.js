import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "portfolio.spec.js",
  workers: 1,
  timeout: 30000,
  use: { channel: "msedge", headless: true, baseURL: "http://127.0.0.1:4321" },
  webServer: {
    command: "node tests/portfolio-server.js",
    url: "http://127.0.0.1:4321",
    reuseExistingServer: false,
  },
  reporter: "list",
});
