import { defineConfig, devices } from "@playwright/test";

const port = 4173;
// GitHub's machines have no graphics card, so the processor draws the 3D scene. `SOFTWARE_GL=1` does the same here.
const software = process.env.SOFTWARE_GL === "1" || !!process.env.CI;

const chromium = {
  // The full browser draws the 3D scene with the graphics card, when there is one.
  channel: "chromium",
  launchOptions: { args: software ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [] },
};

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
    baseURL: `http://127.0.0.1:${port}`,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "phone",
      use: { ...chromium, viewport: { width: 430, height: 860 }, deviceScaleFactor: software ? 1 : 2, hasTouch: true },
    },
    {
      name: "desktop",
      testIgnore: "**/touch.spec.ts",
      use: { ...chromium, viewport: { width: 1440, height: 810 } },
    },
    // Safari's engine in the size of an iPhone 16 Plus, with touch. It is Playwright's own build for this system,
    // not Safari on iOS: graphics driver, memory limits, browser bars and sound of the iPhone stay untested.
    {
      name: "webkit-phone",
      use: { ...devices["iPhone 16 Plus"], locale: "tr-TR", ...(software && { deviceScaleFactor: 1 }) },
    },
  ],
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  },
});
