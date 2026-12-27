import { defineConfig } from "@playwright/test";

const port = 4173;
// GitHub's machines have no graphics card, so the processor draws the 3D scene. `SOFTWARE_GL=1` does the same here.
const software = process.env.SOFTWARE_GL === "1" || !!process.env.CI;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  workers: software ? 2 : 3,
  timeout: software ? 180_000 : 30_000,
  expect: { timeout: software ? 30_000 : 5000 },
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
  use: {
    // The full browser draws the 3D scene with the graphics card, when there is one.
    channel: "chromium",
    launchOptions: { args: software ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [] },
    baseURL: `http://127.0.0.1:${port}`,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "phone", use: { viewport: { width: 430, height: 860 }, deviceScaleFactor: software ? 1 : 2, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 810 } } },
  ],
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  },
});
