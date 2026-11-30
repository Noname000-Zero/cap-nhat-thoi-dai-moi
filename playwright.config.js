import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "ui.spec.js",
  timeout: 40000,
  workers: 1,
  use: { channel: "msedge", baseURL: "http://127.0.0.1:4317", headless: true },
  reporter: "list",
});
