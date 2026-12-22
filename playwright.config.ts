import { defineConfig, devices } from "@playwright/test";

// Browser tests (Playwright). They only read: no sign-in, no orders, no reviews.
// Run against a production build: `npm run build`, then `npm run test:e2e` (it starts `next start` on E2E_PORT).
// To test a server that is already running, set E2E_BASE_URL, e.g. E2E_BASE_URL=http://localhost:3001.
// The backend API must be running: the tests use the real catalogue.
const port = Number(process.env.E2E_PORT || 3002);
const baseURL = process.env.E2E_BASE_URL || `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  // Two workers keep the load on the backend's catalogue rate limit low.
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `npm run start -- -p ${port}`, url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
