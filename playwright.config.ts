import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;

export default defineConfig({
  testDir: 'tests/e2e',
  // Lets CI split the tests of one file across its machines.
  fullyParallel: true,
  // A leftover test.only would let the required check pass on one test.
  forbidOnly: ci,
  // CI uploads the HTML report when the job fails.
  reporter: ci
    ? [['dot'], ['github'], ['html', { open: 'never' }]]
    : [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4186',
    screenshot: 'only-on-failure',
    // Set this only where the pinned Playwright browser cannot be installed.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: {
    command:
      'node apps/web/node_modules/vite/bin/vite.js preview apps/web --host 127.0.0.1 --port 4186 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4186',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 3000 },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'touch',
      use: { ...devices['iPad Mini'], defaultBrowserType: 'chromium' },
    },
  ],
});
