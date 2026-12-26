import { defineConfig } from "@playwright/test";

// Only the live V1 is served. Keep pre-V1 specs as historical examples.
export default defineConfig({
  testDir: "e2e",
  testMatch: /sovereign\.spec\.ts/,
  timeout: 45_000,
  expect: { timeout: 12_000 },
  workers: 2,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3108",
    locale: "fr-FR",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node --require ./e2e/bfl-fixture.cjs ./node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3108",
    url: "http://127.0.0.1:3108/studio",
    reuseExistingServer: false,
    timeout: 90_000,
  },
  projects: [
    ...[{ name: "desktop", width: 1280, height: 800 }, { name: "mobile", width: 390, height: 844 },
      { name: "tablet", width: 1024, height: 600 }, { name: "landscape", width: 844, height: 390 }].map(({ name, width, height }) => ({
        name, use: { viewport: { width, height }, channel: process.env.PLAYWRIGHT_CHANNEL || "chromium",
          launchOptions: { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } },
      })),
    ...(["firefox", "webkit"] as const).map(browserName => ({
      name: browserName, use: { browserName, viewport: { width: 1280, height: 800 } },
    })),
  ],
});
