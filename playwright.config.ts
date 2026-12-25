import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;
// Separate worktrees can test at the same time on different ports.
const port = process.env.E2E_PORT || '4186';
const origin = 'http://127.0.0.1:' + port;
// The same site with fictional content from tests/sample.
const samplePort = String(Number(port) + 1000);
export const sampleOrigin = 'http://127.0.0.1:' + samplePort;
const vite = 'node apps/web/node_modules/vite/bin/vite.js';
const serve = (port: string) =>
  `${vite} preview apps/web --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`;
const sample = '--config tests/sample/vite.config.ts';
const gracefulShutdown = { signal: 'SIGTERM', timeout: 3000 } as const;

export default defineConfig({
  testDir: 'tests/e2e',
  // Lets CI split the tests of one file across its machines.
  fullyParallel: true,
  // A leftover test.only would let the required check pass on one test.
  forbidOnly: ci,
  // Without a GPU, one 3D picture can take a tenth of a second. The longest of
  // these tests need most of the default 30 seconds even on a fast machine.
  timeout: 60_000,
  // CI uploads the HTML report when the job fails.
  reporter: ci
    ? [['dot'], ['github'], ['html', { open: 'never' }]]
    : [['list']],
  use: {
    baseURL: origin,
    screenshot: 'only-on-failure',
    // Set this only where the pinned Playwright browser cannot be installed.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: [
    { command: serve(port), url: origin, gracefulShutdown },
    {
      command: `${vite} build apps/web ${sample} --base=./ && exec ${serve(samplePort)} ${sample}`,
      url: sampleOrigin + '/desktop.html',
      gracefulShutdown,
    },
  ],
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'touch',
      use: { ...devices['iPad Mini'], defaultBrowserType: 'chromium' },
    },
  ],
});
