import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://127.0.0.1:4186' },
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
